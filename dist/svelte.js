import {
  isLibraryPath,
  toProjectPath
} from "./chunk-CUF6J4OV.js";

// packages/adapter-svelte/src/index.ts
function nameFromFile(file) {
  var _a;
  const parts = file.replace(/\\/g, "/").split("/").filter(Boolean);
  let stem = (_a = parts.pop()) == null ? void 0 : _a.replace(/\.[^.]+$/, "");
  if (stem === "index") stem = parts.pop();
  return stem || void 0;
}
function* ancestry(el) {
  let node = el;
  while (node) {
    yield node;
    if (node.parentElement) node = node.parentElement;
    else {
      const root = node.getRootNode();
      node = root instanceof ShadowRoot ? root.host : null;
    }
  }
}
var metaOf = (node) => node.__svelte_meta;
function hasSvelte(doc) {
  if (globalThis.__svelte) return true;
  const els = doc.body ? doc.body.querySelectorAll("*") : [];
  for (let i = 0; i < Math.min(els.length, 200); i++) if (metaOf(els[i])) return true;
  return false;
}
function svelte(options = {}) {
  const origin = typeof location !== "undefined" ? location.origin : void 0;
  const paths = { ...options.projectRoot ? { projectRoot: options.projectRoot } : {}, ...origin ? { origin } : {} };
  const maxHierarchy = options.maxHierarchy ?? 25;
  const toLoc = (l) => ({
    file: toProjectPath(l.file, paths),
    line: l.line,
    column: l.column + 1
    // Svelte's columns are 0-based
  });
  return {
    name: "svelte",
    detect: () => typeof document !== "undefined" && hasSvelte(document),
    resolve(el) {
      var _a;
      let meta;
      let fallback;
      for (const node of ancestry(el)) {
        const m = metaOf(node);
        if (!(m == null ? void 0 : m.loc)) continue;
        fallback ??= m;
        if (!isLibraryPath(toProjectPath(m.loc.file, paths))) {
          meta = m;
          break;
        }
      }
      meta ??= fallback;
      if (!(meta == null ? void 0 : meta.loc)) return null;
      const components = [];
      let outermostFile;
      for (let p = meta.parent ?? null; p; p = p.parent) {
        if (p.type !== "component") continue;
        outermostFile = p.file;
        const site = toLoc(p);
        if (isLibraryPath(site.file ?? "")) continue;
        components.push({ name: p.componentTag || nameFromFile(p.file) || "Anonymous", site });
      }
      const rootFile = outermostFile ?? meta.loc.file;
      const rootName = nameFromFile(toProjectPath(rootFile, paths));
      const names = components.map((c) => c.name);
      if (rootName && !isLibraryPath(toProjectPath(rootFile, paths))) names.push(rootName);
      if (names.length === 0) return null;
      const result = {
        framework: "svelte",
        name: names[0],
        hierarchy: names.slice(0, maxHierarchy).reverse(),
        environment: "client",
        source: toLoc(meta.loc)
      };
      const callSite = (_a = components[0]) == null ? void 0 : _a.site;
      if (callSite) result.callSite = callSite;
      return result;
    }
  };
}
export {
  hasSvelte,
  nameFromFile,
  svelte
};
