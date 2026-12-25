/**
 * A stand-in for Blackmagic's WorkflowIntegration.node, for the tests of the
 * Resolve Studio plugin: the same calls, answered from a small JSON file
 * instead of a running Resolve.
 *
 * MTS_STAND_IN names that file:
 *   { "project": true,
 *     "current": 0,                                      index into timelines, or null
 *     "timelines": [{ "name": "…", "id": "…", "drt": "/path/to/exported.drt" }],
 *     "imports": "/folder/for/imported/files",
 *     "calls": [] }                                      every call that changed something is added here
 *
 * The file is read again for every call, so a test can change Resolve's
 * state while the plugin runs.
 */

const fs = require("node:fs");
const path = require("node:path");

const file = process.env.MTS_STAND_IN;
const read = () => JSON.parse(fs.readFileSync(file, "utf8"));
const write = (state) => fs.writeFileSync(file, JSON.stringify(state, null, 2));
const record = (call) => {
  const state = read();
  state.calls.push(call);
  write(state);
};

function timeline(id) {
  const entry = () => read().timelines.find((candidate) => candidate.id === id);
  return {
    GetName: () => entry().name,
    GetUniqueId: () => id,
    Export(target, type, subtype) {
      record({ call: "Export", id, type, subtype });
      const source = entry().drt;
      if (!source) return false;
      fs.copyFileSync(source, target);
      return true;
    },
    AddMarker(frame, color, name, note, duration, customData) {
      const state = read();
      const markers = (state.timelines.find((candidate) => candidate.id === id).markers ??= []);
      // Like Resolve: one marker per frame.
      if (markers.some((marker) => marker.frame === frame)) return false;
      markers.push({ frame, color, name, note, duration, customData });
      write(state);
      return true;
    },
  };
}

const mediaPool = {
  ImportTimelineFromFile(source, options) {
    const state = read();
    const name = path.basename(source).replace(/\.drt$/i, "");
    const kept = path.join(state.imports, `${state.timelines.length}-${path.basename(source)}`);
    fs.copyFileSync(source, kept);
    const id = `imported-${state.timelines.length}`;
    state.timelines.push({ name, id, drt: kept });
    state.calls.push({ call: "ImportTimelineFromFile", name, options });
    write(state);
    return timeline(id);
  },
};

const project = {
  GetTimelineCount: () => read().timelines.length,
  // Resolve counts from one.
  GetTimelineByIndex: (index) => {
    const entry = read().timelines[index - 1];
    return entry ? timeline(entry.id) : null;
  },
  GetCurrentTimeline: () => {
    const state = read();
    return state.current === null ? null : timeline(state.timelines[state.current].id);
  },
  SetCurrentTimeline(target) {
    const state = read();
    state.current = state.timelines.findIndex((candidate) => candidate.id === target.GetUniqueId());
    state.calls.push({ call: "SetCurrentTimeline", id: target.GetUniqueId() });
    write(state);
    return true;
  },
  GetMediaPool: () => mediaPool,
};

const resolve = {
  // Deliberately without EXPORT_DRT and EXPORT_NONE: the plugin has to know their values itself.
  GetProductName: () => "DaVinci Resolve Studio",
  GetVersionString: () => "21.2.2.9",
  GetProjectManager: () => ({ GetCurrentProject: () => (read().project ? project : null) }),
};

module.exports = {
  Initialize: (pluginId) => {
    record({ call: "Initialize", pluginId });
    return true;
  },
  GetResolve: () => resolve,
  CleanUp: () => true,
};
