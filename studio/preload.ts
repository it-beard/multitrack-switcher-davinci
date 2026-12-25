/**
 * Runs in the plugin's window before its page does, and gives the page the
 * handful of requests it may make of the main process. The page gets no
 * Node, no Electron and no other channel.
 */

import { contextBridge, ipcRenderer } from "electron/renderer";

import { BRIDGE_NAME, channel, CHANNELS } from "../src/host/bridge.ts";

const bridge: Record<string, (...args: unknown[]) => Promise<unknown>> = {};
for (const name of CHANNELS) bridge[name] = (...args) => ipcRenderer.invoke(channel(name), ...args);

contextBridge.exposeInMainWorld(BRIDGE_NAME, bridge);
