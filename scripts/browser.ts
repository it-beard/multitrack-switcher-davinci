/**
 * A headless Chrome to drive, for the tests of the page and for the pictures
 * of the README and the website. Talks to the browser over its DevTools
 * protocol with nothing but what Node has built in.
 *
 * The browser is taken from the CHROME environment variable, or from where
 * Chrome is usually installed.
 */

import { spawn, type ChildProcess } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";

const CANDIDATES = [
  process.env.CHROME ?? "",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];

export const chromePath = (): string | null => CANDIDATES.find((path) => path && existsSync(path)) ?? null;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".gif": "image/gif",
  ".jpg": "image/jpeg",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

/** Serves a folder on this computer only. */
export async function serve(folder: string): Promise<{ url: string; close(): void }> {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    let file = normalize(join(folder, path));
    if (!file.startsWith(folder)) {
      response.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) {
      response.writeHead(404).end("Not found");
      return;
    }
    response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    createReadStream(file).pipe(response);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return { url: `http://127.0.0.1:${port}/`, close: () => void server.close() };
}

export interface Page {
  /** Runs an expression in the page and gives back its value; a promise is waited for. */
  evaluate<T = unknown>(expression: string): Promise<T>;
  /** Waits until the expression is true in the page. */
  waitFor(expression: string, timeoutMs?: number): Promise<void>;
  /** Puts files into a file field, as if the user had picked them. */
  setFiles(selector: string, paths: string[]): Promise<void>;
  /** A PNG of the page, or of the part of it that `selector` covers. */
  screenshot(path: string, selector?: string): Promise<void>;
  goto(url: string): Promise<void>;
  /** Every address the page has asked for. */
  requests: string[];
  /** Errors and failed loads the page has reported. */
  errors: string[];
  send(method: string, params?: Record<string, unknown>): Promise<Record<string, unknown>>;
  /** Answers the page's requests to addresses that start with `prefix` with this JSON, so that a test needs no network. */
  answer(prefix: string, json: unknown): Promise<void>;
}

export interface Browser {
  page(options?: { width?: number; height?: number; scale?: number; downloads?: string }): Promise<Page>;
  close(): Promise<void>;
}

/** Where the `electron` package keeps Electron's program, or null when it has not been downloaded. */
export function electronPath(root: string): string | null {
  try {
    const path = join(root, "node_modules", "electron", "dist", readFileSync(join(root, "node_modules", "electron", "path.txt"), "utf8").trim());
    return existsSync(path) ? path : null;
  } catch {
    return null;
  }
}

/** Waits for a Chromium of any kind to say where its DevTools listen. */
function endpointOf(child: ChildProcess, what: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let text = "";
    const timer = setTimeout(() => reject(new Error(`${what} did not start:\n${text}`)), 30_000);
    child.stderr?.on("data", (chunk: Buffer) => {
      text += chunk.toString();
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(text);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    child.on("exit", () => reject(new Error(`${what} exited:\n${text}`)));
  });
}

export async function launch(): Promise<Browser> {
  const chrome = chromePath();
  if (!chrome) throw new Error("Chrome was not found. Set CHROME to the browser's program file.");
  const profile = mkdtempSync(join(tmpdir(), "mts-chrome-"));
  const child = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars", "--force-color-profile=srgb", "about:blank"], {
    stdio: ["ignore", "ignore", "pipe"],
  });
  return connect(child, await endpointOf(child, "Chrome"), () => rmSync(profile, { recursive: true, force: true, maxRetries: 5 }));
}

/**
 * Starts an Electron application and gives its windows to drive.
 * `program` is Electron's own program file, `folder` the application.
 */
export async function launchElectron(program: string, folder: string, env: Record<string, string>): Promise<Browser & { window(): Promise<Page> }> {
  const profile = mkdtempSync(join(tmpdir(), "mts-electron-"));
  const child = spawn(program, ["--remote-debugging-port=0", `--user-data-dir=${profile}`, folder], { stdio: ["ignore", "ignore", "pipe"], env: { ...process.env, ...env } });
  return connect(child, await endpointOf(child, "Electron"), () => rmSync(profile, { recursive: true, force: true, maxRetries: 5 }));
}

async function connect(child: ChildProcess, endpoint: string, cleanUp: () => void): Promise<Browser & { window(): Promise<Page> }> {
  const socket = new WebSocket(endpoint);
  await new Promise<void>((resolve, reject) => {
    socket.addEventListener("open", () => resolve());
    socket.addEventListener("error", () => reject(new Error("Could not connect to Chrome.")));
  });
  let nextId = 1;
  const waiting = new Map<number, { resolve(value: Record<string, unknown>): void; reject(error: Error): void }>();
  const listeners: Array<(session: string, method: string, params: Record<string, unknown>) => void> = [];
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data)) as { id?: number; result?: Record<string, unknown>; error?: { message: string }; method?: string; params?: Record<string, unknown>; sessionId?: string };
    if (message.id !== undefined) {
      const entry = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) entry?.reject(new Error(message.error.message));
      else entry?.resolve(message.result ?? {});
    } else if (message.method) {
      for (const listener of listeners) listener(message.sessionId ?? "", message.method, message.params ?? {});
    }
  });
  const send = (method: string, params: Record<string, unknown> = {}, sessionId?: string) =>
    new Promise<Record<string, unknown>>((resolve, reject) => {
      const id = nextId++;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });

  const attach = async (targetId: string, options: { width?: number; height?: number; scale?: number; downloads?: string; ownSize?: boolean }): Promise<Page> => {
      const { sessionId } = (await send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
      const call = (method: string, params: Record<string, unknown> = {}) => send(method, params, sessionId);
      const requests: string[] = [];
      const errors: string[] = [];
      const answers: Array<{ prefix: string; json: unknown }> = [];
      listeners.push((session, method, params) => {
        if (session !== sessionId) return;
        if (method === "Fetch.requestPaused") {
          const { requestId, request } = params as { requestId: string; request: { url: string } };
          const found = answers.find((entry) => request.url.startsWith(entry.prefix));
          if (!found) return void call("Fetch.continueRequest", { requestId }).catch(() => undefined);
          const headers = [
            { name: "Content-Type", value: "application/json; charset=utf-8" },
            { name: "Access-Control-Allow-Origin", value: "*" },
          ];
          return void call("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: headers, body: Buffer.from(JSON.stringify(found.json)).toString("base64") }).catch(() => undefined);
        }
        if (method === "Network.requestWillBeSent") requests.push((params.request as { url: string }).url);
        if (method === "Network.loadingFailed" && !(params as { canceled?: boolean }).canceled) errors.push(`load failed: ${String(params.errorText)}`);
        if (method === "Runtime.exceptionThrown") errors.push(JSON.stringify((params.exceptionDetails as { exception?: { description?: string }; text?: string }).exception?.description ?? params.exceptionDetails));
        if (method === "Runtime.consoleAPICalled" && params.type === "error") errors.push((params.args as Array<{ value?: unknown; description?: string }>).map((arg) => String(arg.value ?? arg.description)).join(" "));
        if (method === "Log.entryAdded" && (params.entry as { level: string }).level === "error") errors.push((params.entry as { text: string }).text);
      });
      for (const domain of ["Page", "Runtime", "Network", "DOM", "Log"]) await call(`${domain}.enable`);
      if (!options.ownSize) await call("Emulation.setDeviceMetricsOverride", { width: options.width ?? 1200, height: options.height ?? 900, deviceScaleFactor: options.scale ?? 1, mobile: false });
      if (options.downloads) await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: options.downloads });

      const evaluate = async <T>(expression: string): Promise<T> => {
        const answer = (await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })) as { result: { value: T }; exceptionDetails?: { text: string; exception?: { description?: string } } };
        if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.exception?.description ?? answer.exceptionDetails.text);
        return answer.result.value;
      };
      const waitFor = async (expression: string, timeoutMs = 30_000) => {
        const until = Date.now() + timeoutMs;
        for (;;) {
          if (await evaluate<boolean>(`Boolean(${expression})`)) return;
          if (Date.now() > until) throw new Error(`Waited ${timeoutMs} ms for: ${expression}`);
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      };
      return {
        evaluate,
        waitFor,
        requests,
        errors,
        send: call,
        async answer(prefix, json) {
          answers.push({ prefix, json });
          await call("Fetch.enable", { patterns: answers.map((entry) => ({ urlPattern: `${entry.prefix}*` })) });
        },
        async goto(url) {
          await call("Page.navigate", { url });
          await waitFor("document.readyState === 'complete'");
        },
        async setFiles(selector, paths) {
          const { root } = (await call("DOM.getDocument")) as { root: { nodeId: number } };
          const { nodeId } = (await call("DOM.querySelector", { nodeId: root.nodeId, selector })) as { nodeId: number };
          if (!nodeId) throw new Error(`No element matches ${selector}`);
          await call("DOM.setFileInputFiles", { nodeId, files: paths });
        },
        async screenshot(path, selector) {
          const params: Record<string, unknown> = { format: "png", captureBeyondViewport: true };
          if (selector) {
            const box = await evaluate<{ x: number; y: number; width: number; height: number } | null>(
              `(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`,
            );
            if (!box) throw new Error(`No element matches ${selector}`);
            params.clip = { ...box, scale: 1 };
          } else {
            // The whole page, not just the part of it the window shows.
            const { cssContentSize } = (await call("Page.getLayoutMetrics")) as { cssContentSize: { width: number; height: number } };
            params.clip = { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 };
          }
          const { data } = (await call("Page.captureScreenshot", params)) as { data: string };
          writeFileSync(path, Buffer.from(data, "base64"));
        },
      };
  };

  return {
    async page(options = {}) {
      const { targetId } = (await send("Target.createTarget", { url: "about:blank" })) as { targetId: string };
      return attach(targetId, options);
    },
    /** The window the application opened itself. */
    async window() {
      for (let i = 0; i < 200; i++) {
        const { targetInfos } = (await send("Target.getTargets")) as { targetInfos: Array<{ targetId: string; type: string; url: string }> };
        const found = targetInfos.find((target) => target.type === "page" && target.url.startsWith("file:"));
        if (found) return attach(found.targetId, { ownSize: true });
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw new Error("The application opened no window.");
    },
    async close() {
      socket.close();
      child.kill();
      await new Promise((resolve) => setTimeout(resolve, 300));
      cleanUp();
    },
  };
}
