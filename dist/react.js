import {
  isLibraryPath,
  toProjectPath
} from "./chunk-TNRUERDF.js";

// packages/adapter-react/src/fiber.ts
var COMPONENT_TAGS = /* @__PURE__ */ new Set([0, 1, 2, 11, 14, 15]);
var FIBER_KEY = /^__react(Fiber|InternalInstance)\$/;
var CONTAINER_KEY = /^__reactContainer\$/;
function fiberKey(node) {
  return Object.keys(node).find((k) => FIBER_KEY.test(k));
}
function fiberFor(el) {
  for (let node = el; node; node = node.parentElement) {
    const key = fiberKey(node);
    if (key) return node[key] ?? null;
  }
  return null;
}
function hasReact(doc) {
  const hook = globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  if ((hook == null ? void 0 : hook.renderers) && hook.renderers.size > 0) return true;
  const els = doc.body ? doc.body.querySelectorAll("*") : [];
  for (let i = 0; i < Math.min(els.length, 200); i++) {
    const keys = Object.keys(els[i]);
    if (keys.some((k) => FIBER_KEY.test(k) || CONTAINER_KEY.test(k))) return true;
  }
  return false;
}
function componentName(type) {
  if (!type) return null;
  if (typeof type === "function") {
    const t = type;
    return t.displayName || t.name || null;
  }
  if (typeof type === "object") {
    const t = type;
    return t.displayName || componentName(t.render) || componentName(t.type);
  }
  return null;
}
function stackOf(value) {
  if (!value) return void 0;
  if (typeof value === "string") return value;
  const s = value.stack;
  return typeof s === "string" ? s : void 0;
}
function serverComponents(f) {
  if (!Array.isArray(f._debugInfo)) return [];
  const out = [];
  for (const entry of f._debugInfo) {
    const e = entry;
    if (typeof (e == null ? void 0 : e.name) !== "string" || typeof e.env !== "string") continue;
    const info = { name: e.name, env: e.env };
    const stack = stackOf(e.debugStack);
    if (stack) info.stack = stack;
    out.push(info);
  }
  return out;
}

// packages/adapter-react/src/sourcemap.ts
var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var LOOKUP = new Int8Array(128).fill(-1);
for (let i = 0; i < B64.length; i++) LOOKUP[B64.charCodeAt(i)] = i;
var COMMA = 44;
var SEMICOLON = 59;
function decodeMappings(mappings) {
  const lines = [];
  let line = [];
  const fields = [];
  let genCol = 0, src = 0, oLine = 0, oCol = 0;
  let value = 0, shift = 0;
  const flushSegment = () => {
    if (fields.length === 0) return;
    genCol += fields[0];
    if (fields.length >= 4) {
      src += fields[1];
      oLine += fields[2];
      oCol += fields[3];
      line.push(genCol, src, oLine, oCol);
    } else {
      line.push(genCol, -1, 0, 0);
    }
    fields.length = 0;
  };
  for (let i = 0; i <= mappings.length; i++) {
    const ch = i < mappings.length ? mappings.charCodeAt(i) : SEMICOLON;
    if (ch === COMMA || ch === SEMICOLON) {
      flushSegment();
      if (ch === SEMICOLON) {
        lines.push(Int32Array.from(line));
        line = [];
        genCol = 0;
      }
      continue;
    }
    const digit = ch < 128 ? LOOKUP[ch] : -1;
    if (digit < 0) throw new Error(`invalid source map character at ${i}`);
    value += (digit & 31) * 2 ** shift;
    if (digit & 32) {
      shift += 5;
    } else {
      const negative = value % 2 === 1;
      const magnitude = Math.floor(value / 2);
      fields.push(negative ? -magnitude : magnitude);
      value = 0;
      shift = 0;
    }
  }
  return lines;
}
function resolveSource(source, sourceRoot, mapUrl) {
  const joined = sourceRoot && !/^[a-z][\w+.-]*:/i.test(source) ? `${sourceRoot.replace(/\/?$/, "/")}${source}` : source;
  try {
    return new URL(joined, mapUrl).href;
  } catch {
    return joined;
  }
}
var BasicSourceMap = class {
  constructor(raw, mapUrl) {
    this.raw = raw;
    this.sources = (raw.sources ?? []).map((s) => resolveSource(s ?? "", raw.sourceRoot, mapUrl));
  }
  raw;
  lines;
  sources;
  originalPositionFor(line, column) {
    this.lines ??= decodeMappings(this.raw.mappings ?? "");
    const segs = this.lines[line - 1];
    if (!segs || segs.length === 0) return null;
    const col = column - 1;
    let lo = 0, hi = segs.length / 4 - 1, found = -1;
    while (lo <= hi) {
      const mid = lo + hi >> 1;
      if (segs[mid * 4] <= col) {
        found = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (found < 0) return null;
    const src = segs[found * 4 + 1];
    if (src < 0) return null;
    const source = this.sources[src];
    if (source === void 0) return null;
    return { source, line: segs[found * 4 + 2] + 1, column: segs[found * 4 + 3] + 1 };
  }
};
var IndexSourceMap = class {
  sections;
  constructor(raw, mapUrl) {
    this.sections = (raw.sections ?? []).filter((s) => s.map).map((s) => ({ line: s.offset.line, column: s.offset.column, map: parseSourceMap(s.map, mapUrl) }));
  }
  originalPositionFor(line, column) {
    const l = line - 1, c = column - 1;
    let hit;
    for (const s of this.sections) {
      if (s.line < l || s.line === l && s.column <= c) hit = s;
      else break;
    }
    if (!hit) return null;
    const relLine = l - hit.line + 1;
    const relCol = l === hit.line ? c - hit.column + 1 : column;
    return hit.map.originalPositionFor(relLine, relCol);
  }
};
function parseSourceMap(raw, mapUrl) {
  return raw.sections ? new IndexSourceMap(raw, mapUrl) : new BasicSourceMap(raw, mapUrl);
}
function extractSourceMappingUrl(code) {
  const re = /\/\/[#@][ \t]*sourceMappingURL=([^\s'"]+)/g;
  let last = null;
  for (let m = re.exec(code); m; m = re.exec(code)) last = m[1] ?? null;
  return last;
}
function decodeDataUrl(url) {
  const comma = url.indexOf(",");
  const meta = url.slice(5, comma);
  const data = url.slice(comma + 1);
  if (!meta.endsWith(";base64")) return decodeURIComponent(data);
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// packages/adapter-react/src/stack.ts
var V8 = /^\s*at (?:(?:async |new )?(.*?) \()?(.+?):(\d+):(\d+)\)?$/;
var GECKO = /^(.*?)@(.+?):(\d+):(\d+)$/;
var CREATION_FN = /(^|\.)(jsxs?DEV|jsxs?|jsxWithValidation\w*|createElement|fakeJSXCallSite)$/;
var BOTTOM_FRAME = /react[_-]stack[_-]bottom[_-]frame/;
function parseStack(stack) {
  const frames = [];
  for (const raw of stack.split("\n")) {
    if (BOTTOM_FRAME.test(raw)) break;
    const m = raw.match(V8) ?? raw.trim().match(GECKO);
    if (!m) continue;
    const [, fn, url, line, column] = m;
    if (!url || url === "native" || url === "<anonymous>") continue;
    if (fn && CREATION_FN.test(fn)) continue;
    const frame = { url, line: Number(line), column: Number(column) };
    if (fn) frame.fn = fn;
    frames.push(frame);
  }
  return frames;
}
function isServerFrame(url) {
  return /^(about|rsc):\/\/React\/Server\//.test(url);
}
function serverFrameFile(url) {
  return url.replace(/^(about|rsc):\/\/React\/Server\//, "").replace(/\?\d+$/, "");
}

// packages/adapter-react/src/resolver.ts
var ScriptMaps = class {
  constructor(fetchText) {
    this.fetchText = fetchText;
  }
  fetchText;
  cache = /* @__PURE__ */ new Map();
  get(scriptUrl) {
    let p = this.cache.get(scriptUrl);
    if (!p) {
      p = this.load(scriptUrl).catch(() => null);
      this.cache.set(scriptUrl, p);
    }
    return p;
  }
  has(scriptUrl) {
    return this.cache.has(scriptUrl);
  }
  async load(scriptUrl) {
    const res = await this.fetchText(scriptUrl);
    if (!res.ok) return null;
    const ref = extractSourceMappingUrl(await res.text());
    if (!ref) return null;
    if (ref.startsWith("data:")) return parseSourceMap(JSON.parse(decodeDataUrl(ref)), scriptUrl);
    const mapUrl = new URL(ref, scriptUrl).href;
    const mapRes = await this.fetchText(mapUrl);
    return mapRes.ok ? parseSourceMap(JSON.parse(await mapRes.text()), mapUrl) : null;
  }
};
var StackResolver = class {
  constructor(maps, paths, resolveServerFrames) {
    this.maps = maps;
    this.paths = paths;
    this.resolveServerFrames = resolveServerFrames;
  }
  maps;
  paths;
  resolveServerFrames;
  cache = /* @__PURE__ */ new Map();
  /** The first frame of an element-creation stack that maps to app code. */
  firstAppFrame(stack) {
    let p = this.cache.get(stack);
    if (!p) {
      p = this.resolve(parseStack(stack)).catch(() => null);
      this.cache.set(stack, p);
    }
    return p;
  }
  async resolve(frames) {
    const serverFrames = frames.filter((f) => isServerFrame(f.url));
    const serverResults = serverFrames.length > 0 && this.resolveServerFrames ? await this.resolveServerFrames(serverFrames).catch(() => []) : [];
    let unknown = false;
    for (const frame of frames) {
      let loc = null;
      if (isServerFrame(frame.url)) {
        const r = serverResults[serverFrames.indexOf(frame)];
        if (r) loc = { ...r, file: toProjectPath(r.file, this.paths) };
      } else if (/^https?:/.test(frame.url)) {
        const map = await this.maps.get(frame.url);
        const pos = map == null ? void 0 : map.originalPositionFor(frame.line, frame.column);
        if (pos) loc = { file: toProjectPath(pos.source, this.paths), line: pos.line, column: pos.column };
      }
      if (!loc) {
        unknown = true;
        continue;
      }
      if (isLibraryPath(loc.file)) continue;
      return loc;
    }
    return unknown ? null : "library";
  }
};

// packages/adapter-react/src/index.ts
function toLocation(r) {
  if (!r || r === "library") return void 0;
  const loc = { file: r.file, line: r.line };
  if (r.column !== void 0) loc.column = r.column;
  return loc;
}
function react(options = {}) {
  const origin = typeof location !== "undefined" ? location.origin : void 0;
  const paths = { ...options.projectRoot ? { projectRoot: options.projectRoot } : {}, ...origin ? { origin } : {} };
  const maps = new ScriptMaps((url) => fetch(url));
  const resolver = new StackResolver(maps, paths, options.resolveServerFrames);
  const timeoutMs = options.sourceTimeoutMs ?? 400;
  const maxHierarchy = options.maxHierarchy ?? 25;
  return {
    name: "react",
    detect: () => typeof document !== "undefined" && hasReact(document),
    async resolve(el) {
      const host = fiberFor(el);
      if (!host) return null;
      const deadline = new Promise((r) => setTimeout(() => r(null), timeoutMs));
      const withDeadline = (p) => Promise.race([p, deadline]);
      const legacy = host._debugSource != null;
      const locate = (stack, debugSource) => {
        if (debugSource) {
          const file = toProjectPath(debugSource.fileName, paths);
          return Promise.resolve(isLibraryPath(file) ? "library" : { file, line: debugSource.lineNumber, ...debugSource.columnNumber ? { column: debugSource.columnNumber } : {} });
        }
        if (legacy) return Promise.resolve("library");
        return stack ? withDeadline(resolver.firstAppFrame(stack)) : Promise.resolve(null);
      };
      const entries = [];
      for (let f = host; f; f = f.return) {
        if (COMPONENT_TAGS.has(f.tag)) {
          const name = componentName(f.type) ?? componentName(f.elementType);
          if (name) entries.push({ name, server: false, site: locate(stackOf(f._debugStack), f._debugSource) });
        }
        for (const s of serverComponents(f).reverse()) {
          entries.push({ name: s.name, server: true, site: s.stack ? withDeadline(resolver.firstAppFrame(s.stack)) : Promise.resolve(null) });
        }
      }
      const [sourceResult, ...sites] = await Promise.all([
        locate(stackOf(host._debugStack), host._debugSource),
        ...entries.map((e) => e.site)
      ]);
      const kept = [];
      entries.forEach((e, i) => {
        const site = sites[i] ?? null;
        if (!e.server && site === "library") return;
        const prev = kept[kept.length - 1];
        if (prev && prev.name === e.name && prev.server === e.server) return;
        kept.push({ name: e.name, server: e.server, site });
      });
      const nearest = kept[0];
      if (!nearest) return null;
      const result = {
        framework: "react",
        name: nearest.name,
        hierarchy: kept.slice(0, maxHierarchy).map((e) => e.name).reverse(),
        environment: nearest.server ? "server" : "client"
      };
      const source = toLocation(sourceResult);
      const callSite = toLocation(nearest.site);
      if (source) result.source = source;
      if (callSite) result.callSite = callSite;
      return result;
    },
    /** Loads source maps for the page's scripts ahead of the first capture. */
    async prepare() {
      if (typeof performance === "undefined" || !origin) return;
      const urls = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.startsWith(origin) && /\.(m?js|jsx|tsx?)(\?|$)/.test(u) && !u.includes("/.vite/deps/")).slice(0, 40);
      for (const u of urls) if (!maps.has(u)) await maps.get(u);
    }
  };
}
export {
  isLibraryPath,
  isServerFrame,
  parseStack,
  react,
  serverFrameFile,
  toProjectPath
};
