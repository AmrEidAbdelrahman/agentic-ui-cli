import {
  AdapterRegistry,
  DEFAULT_IGNORE_ATTRIBUTE,
  DEFAULT_RULES,
  MAX_SCREENSHOTS,
  applyResult,
  applyRules,
  areaTarget,
  captureElement,
  createAnnotation,
  emptyReport,
  filedLinks,
  filedToDelete,
  filedUnlinked,
  findText,
  flowNote,
  isUnsent,
  missingSections,
  onPage,
  pageInfo,
  relocate,
  sanitizeUrl,
  screenshotsOf,
  setupDetails,
  severityLabel,
  textTarget,
  toMarkdown
} from "./chunk-2RTHBEFV.js";

// packages/toolbar/src/dom.ts
var PROPERTIES = /* @__PURE__ */ new Set(["value", "checked", "disabled", "selected", "textContent"]);
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === void 0 || v === null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") {
      el.addEventListener(k.slice(2), v);
    } else if (PROPERTIES.has(k)) {
      el[k] = v;
    } else {
      el.setAttribute(k, v === true ? "" : String(v));
    }
  }
  for (const c of children) {
    if (c === null || c === void 0 || c === false) continue;
    el.append(typeof c === "number" ? String(c) : c);
  }
  return el;
}
function clear(el) {
  while (el.firstChild) el.firstChild.remove();
}
function place(el, x, y, w, hgt) {
  el.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
  if (w !== void 0) el.style.width = `${Math.max(0, Math.round(w))}px`;
  if (hgt !== void 0) el.style.height = `${Math.max(0, Math.round(hgt))}px`;
}

// packages/toolbar/src/problems.ts
var STORE_KEY = "agentic-ui:problems";
var KEEP = 300;
var REPEAT_MS = 1e3;
var clean = (message) => message.replace(/\s+/g, " ").trim().slice(0, 300);
function where(file, line) {
  if (!file) return void 0;
  try {
    const u = new URL(file, location.href);
    const name = u.pathname.split("/").filter(Boolean).pop() ?? u.pathname;
    return line ? `${name}:${line}` : name;
  } catch {
    return void 0;
  }
}
function describe(v) {
  if (v instanceof Error) {
    const m = /\(?((?:https?|webpack|file):[^\s)]+?):(\d+):\d+\)?/.exec(v.stack ?? "");
    return { message: `${v.name}: ${v.message}`, ...m ? { source: where(m[1], Number(m[2])) } : {} };
  }
  if (typeof v === "string") return { message: v };
  try {
    return { message: JSON.stringify(v) ?? String(v) };
  } catch {
    return { message: String(v) };
  }
}
function shortUrl(url) {
  let s;
  try {
    s = sanitizeUrl(new URL(url, location.href).href);
  } catch {
    return url.slice(0, 200);
  }
  return (s.startsWith(location.origin) ? s.slice(location.origin.length) || "/" : s).slice(0, 200);
}
function load() {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((p) => p && typeof p.seq === "number" && typeof p.message === "string") : [];
  } catch {
    return [];
  }
}
var LOG = "__agenticUIProblems";
function ownRequest(input, init2) {
  try {
    const headers = new Headers((init2 == null ? void 0 : init2.headers) ?? (input instanceof Request ? input.headers : void 0));
    if (headers.has("x-agentic-ui-token")) return true;
    const u = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, location.href);
    return u.hostname === "127.0.0.1" && u.pathname === "/pair/complete";
  } catch {
    return false;
  }
}
function watchProblems(opts) {
  var _a;
  const g = globalThis;
  const running = g[LOG];
  if (running) return running;
  const problems = load();
  let seq = ((_a = problems.at(-1)) == null ? void 0 : _a.seq) ?? 0;
  const listeners = /* @__PURE__ */ new Set();
  const undo = [];
  let saveTimer;
  const save2 = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        sessionStorage.setItem(STORE_KEY, JSON.stringify(problems));
      } catch {
      }
    }, 300);
  };
  let adding = false;
  const add = (kind, message, source, request) => {
    if (adding) return;
    const text = clean(message);
    if (!text) return;
    adding = true;
    try {
      const now = Date.now();
      const last = problems.at(-1);
      if (last && last.kind === kind && last.message === text && last.source === source && now - last.at <= REPEAT_MS) {
        last.count++;
        last.at = now;
      } else {
        problems.push({ seq: ++seq, at: now, kind, message: text, ...source ? { source } : {}, ...request ? { request } : {}, page: location.pathname, count: 1 });
        if (problems.length > KEEP) problems.shift();
      }
      save2();
      for (const fn of listeners) {
        try {
          fn();
        } catch {
        }
      }
    } finally {
      adding = false;
    }
  };
  const failed = (method, url, status, why) => {
    const u = shortUrl(url);
    add("network", `${method} ${u} ${status ?? `failed${why ? `: ${why}` : ""}`}`, void 0, { method, url: u, status });
  };
  if (opts.console || opts.network) {
    const onError = (e) => {
      if (!(e instanceof ErrorEvent)) {
        if (!opts.network) return;
        const el = e.target;
        const url = el && (el.currentSrc || el.src || el.href);
        if (url && typeof url === "string") failed("GET", url, null, `${el.tagName.toLowerCase()} didn't load`);
        return;
      }
      if (!opts.console) return;
      const d = e.error ? describe(e.error) : { message: e.message };
      add("error", d.message, d.source ?? where(e.filename, e.lineno));
    };
    addEventListener("error", onError, true);
    undo.push(() => removeEventListener("error", onError, true));
  }
  if (opts.console) {
    const onRejection = (e) => {
      const d = describe(e.reason);
      add("error", `Unhandled promise rejection: ${d.message}`, d.source);
    };
    addEventListener("unhandledrejection", onRejection);
    undo.push(() => removeEventListener("unhandledrejection", onRejection));
    const error = console.error;
    const warn = console.warn;
    console.error = function(...args) {
      try {
        const first = args.find((a) => a instanceof Error);
        const d = first ? describe(first) : { message: args.map((a) => describe(a).message).join(" ") };
        add("error", d.message, d.source);
      } catch {
      }
      return error.apply(this, args);
    };
    console.warn = function(...args) {
      try {
        add("warning", args.map((a) => describe(a).message).join(" "));
      } catch {
      }
      return warn.apply(this, args);
    };
    undo.push(() => {
      console.error = error;
      console.warn = warn;
    });
  }
  if (opts.network) {
    const originalFetch = window.fetch;
    window.fetch = async function(...args) {
      const [input, init2] = args;
      if (ownRequest(input, init2)) return originalFetch.apply(this, args);
      let method = "GET";
      let url = "";
      try {
        method = ((init2 == null ? void 0 : init2.method) ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
        url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      } catch {
      }
      try {
        const res = await originalFetch.apply(this, args);
        if (res.status >= 400) failed(method, url, res.status);
        return res;
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) failed(method, url, null, err instanceof Error ? err.message : void 0);
        throw err;
      }
    };
    const proto = XMLHttpRequest.prototype;
    const open = proto.open;
    const send = proto.send;
    const info = /* @__PURE__ */ new WeakMap();
    proto.open = function(...args) {
      try {
        info.set(this, { method: String(args[0]).toUpperCase(), url: String(args[1]) });
      } catch {
      }
      return open.apply(this, args);
    };
    proto.send = function(...args) {
      let aborted = false;
      this.addEventListener("abort", () => {
        aborted = true;
      });
      this.addEventListener("loadend", () => {
        const i = info.get(this);
        if (!i || aborted) return;
        if (this.status >= 400) failed(i.method, i.url, this.status);
        else if (this.status === 0) failed(i.method, i.url, null);
      });
      return send.apply(this, args);
    };
    undo.push(() => {
      window.fetch = originalFetch;
      proto.open = open;
      proto.send = send;
    });
  }
  const log = {
    list: () => problems.slice(),
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    dispose() {
      for (const fn of undo.splice(0)) fn();
      listeners.clear();
      clearTimeout(saveTimer);
      if (g[LOG] === log) delete g[LOG];
    }
  };
  g[LOG] = log;
  return log;
}
var NO_PROBLEMS = { error: 0, warning: 0, network: 0 };
function problemCounts(list2) {
  const c = { ...NO_PROBLEMS };
  for (const p of list2) c[p.kind] += p.count;
  return c;
}
function flowEvents(list2, startedAt) {
  return list2.filter((p) => p.at >= startedAt).map((p) => ({
    t: p.at - startedAt,
    kind: p.kind,
    message: p.message,
    count: p.count,
    ...p.source ? { source: p.source } : {},
    ...p.request ? { request: p.request } : {},
    page: p.page
  }));
}

// packages/toolbar/src/icons.ts
var PATHS = {
  cursor: '<path d="M4.04 4.04 10.5 20l2.3-6.7 6.7-2.3z"/><path d="m13.5 13.5 5 5"/>',
  notes: '<path d="M21 14.5a2 2 0 0 1-2 2H8l-5 4.5V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 8.5h8M8 12h5"/>',
  send: '<path d="M14.5 21.2a.6.6 0 0 0 1.1-.05l6.3-18.4a.6.6 0 0 0-.75-.75L2.8 8.3a.6.6 0 0 0-.05 1.1l7.6 3.06a2 2 0 0 1 1.1 1.1z"/><path d="m21.8 2.2-10.9 10.9"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  /** A coding agent, e.g. Claude Code over MCP. */
  agent: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>',
  /** An issue tracker, e.g. Jira. */
  tracker: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M12 8l4 4-4 4-4-4z"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/>',
  sliders: '<path d="M20 7h-9M14 17H4"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  more: '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
  text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  area: '<path d="M5 3a2 2 0 0 0-2 2M19 3a2 2 0 0 1 2 2M21 19a2 2 0 0 1-2 2M5 21a2 2 0 0 1-2-2M9 3h1.5M9 21h1.5M13.5 3H15M13.5 21H15M3 9v1.5M21 9v1.5M3 13.5V15M21 13.5V15"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  sparkle: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/>',
  warning: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  /** A failed request: up and down arrows. */
  network: '<path d="M7 3v14M3 13l4 4 4-4M17 21V7M13 11l4-4 4 4"/>',
  /** Flow: record the tab. */
  record: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  unlink: '<path d="m18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71M5.17 11.75l-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71M8 2v3M2 8h3M16 22v-3M22 16h-3"/>'
};
function icon(name, size = 16) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[name]}</svg>`;
  return document.importNode(new DOMParser().parseFromString(svg, "image/svg+xml").documentElement, true);
}

// packages/toolbar/src/shortcut.ts
var MODIFIERS = ["Ctrl", "Alt", "Shift", "Meta"];
var DEFAULT_SHORTCUT = "Alt+Shift+KeyA";
function parseShortcut(s) {
  const parts = s.split("+").filter(Boolean);
  const code = parts.pop();
  if (!code) return null;
  const mods = /* @__PURE__ */ new Set();
  for (const p of parts) {
    if (!MODIFIERS.includes(p)) return null;
    mods.add(p);
  }
  return { mods, code };
}
function matchesShortcut(e, shortcut) {
  const p = parseShortcut(shortcut);
  if (!p || e.code !== p.code) return false;
  return e.ctrlKey === p.mods.has("Ctrl") && e.altKey === p.mods.has("Alt") && e.shiftKey === p.mods.has("Shift") && e.metaKey === p.mods.has("Meta");
}
function shortcutFromEvent(e) {
  if (/^(Control|Alt|Shift|Meta|OS)(Left|Right)?$/.test(e.code)) return null;
  const mods = [];
  if (e.ctrlKey) mods.push("Ctrl");
  if (e.altKey) mods.push("Alt");
  if (e.shiftKey) mods.push("Shift");
  if (e.metaKey) mods.push("Meta");
  if (mods.length === 0 || mods.length === 1 && mods[0] === "Shift") return null;
  return [...mods, e.code].join("+");
}
function formatShortcut(s, mac = isMac()) {
  const p = parseShortcut(s);
  if (!p) return s;
  const key = p.code.replace(/^Key/, "").replace(/^Digit/, "");
  if (mac) {
    const sym = { Ctrl: "\u2303", Alt: "\u2325", Shift: "\u21E7", Meta: "\u2318" };
    return MODIFIERS.filter((m) => p.mods.has(m)).map((m) => sym[m]).join("") + key;
  }
  return [...MODIFIERS.filter((m) => p.mods.has(m)), key].join("+");
}
function isMac() {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

// packages/toolbar/src/store.ts
var ANNOTATION_COLORS = [
  { name: "Purple", value: "" },
  { name: "Red", value: "#e5484d" },
  { name: "Orange", value: "#dd5f0e" },
  { name: "Green", value: "#2f9e68" },
  { name: "Teal", value: "#0e8f9b" },
  { name: "Blue", value: "#0b7ae3" },
  { name: "Pink", value: "#d6409f" },
  { name: "Gray", value: "#6f6e77" }
];
var DEFAULT_ANNOTATION_COLOR = "#6457f9";
var DEFAULT_SETTINGS = { shortcut: DEFAULT_SHORTCUT, position: "bottom-right", disabledHandlers: [], theme: "dark", color: "" };
var POSITIONS = ["bottom-right", "bottom-left", "top-right", "top-left"];
var THEMES = ["dark", "light", "system"];
function read(key) {
  var _a;
  try {
    const raw = (_a = globalThis.localStorage) == null ? void 0 : _a.getItem(key);
    return raw ? JSON.parse(raw) : void 0;
  } catch {
    return void 0;
  }
}
function write(key, value) {
  var _a;
  try {
    (_a = globalThis.localStorage) == null ? void 0 : _a.setItem(key, JSON.stringify(value));
  } catch {
  }
}
var localStorageBackend = { get: read, set: write };
function isPromise(v) {
  return !!v && typeof v.then === "function";
}
function isAnnotation(v) {
  const a = v;
  return !!a && a.schemaVersion === 1 && typeof a.id === "string" && typeof a.comment === "string" && !!a.target;
}
var AnnotationStore = class {
  constructor(key, storage = localStorageBackend) {
    this.key = key;
    this.storage = storage;
    var _a;
    const parse = (v) => Array.isArray(v) ? v.filter(isAnnotation) : [];
    const stored = storage.get(key);
    if (isPromise(stored)) {
      this.items = [];
      this.ready = stored.then((v) => {
        const loaded = parse(v);
        const ids = new Set(loaded.map((a) => a.id));
        this.items = [...loaded, ...this.items.filter((a) => !ids.has(a.id))];
        this.notify();
      }, () => {
      });
    } else {
      this.items = parse(stored);
      this.ready = Promise.resolve();
    }
    this.unwatch = (_a = storage.watch) == null ? void 0 : _a.call(storage, key, (v) => {
      this.items = parse(v);
      this.notify();
    });
  }
  key;
  storage;
  items;
  listeners = /* @__PURE__ */ new Set();
  /** Resolves once stored annotations are loaded (immediately for localStorage). */
  ready;
  unwatch;
  dispose() {
    var _a;
    (_a = this.unwatch) == null ? void 0 : _a.call(this);
  }
  all() {
    return this.items;
  }
  get(id) {
    return this.items.find((a) => a.id === id);
  }
  add(a) {
    this.items = [...this.items, a];
    this.commit();
  }
  update(id, patch) {
    let changed = false;
    this.items = this.items.map((a) => {
      if (a.id !== id) return a;
      changed = true;
      return { ...a, ...patch };
    });
    if (changed) this.commit();
  }
  remove(ids) {
    const drop = new Set(ids);
    this.items = this.items.filter((a) => !drop.has(a.id));
    this.commit();
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  commit() {
    try {
      const r = this.storage.set(this.key, this.items);
      if (isPromise(r)) r.catch(() => {
      });
    } catch {
    }
    this.notify();
  }
  notify() {
    for (const fn of this.listeners) fn();
  }
};
function loadSettings(key, defaults = {}, saved = read(key)) {
  return normalizeSettings(defaults, saved ?? {});
}
function normalizeSettings(defaults, saved) {
  const merged = { ...DEFAULT_SETTINGS, ...defaults, ...saved };
  return {
    shortcut: typeof merged.shortcut === "string" ? merged.shortcut : DEFAULT_SETTINGS.shortcut,
    position: POSITIONS.includes(merged.position) ? merged.position : DEFAULT_SETTINGS.position,
    disabledHandlers: Array.isArray(merged.disabledHandlers) ? merged.disabledHandlers.filter((h2) => typeof h2 === "string") : [],
    theme: THEMES.includes(merged.theme) ? merged.theme : DEFAULT_SETTINGS.theme,
    color: ANNOTATION_COLORS.some((c) => c.value === merged.color) ? merged.color : ""
  };
}
function saveSettings(key, settings, storage = localStorageBackend) {
  try {
    const r = storage.set(key, settings);
    if (isPromise(r)) r.catch(() => {
    });
  } catch {
  }
}
function readSettings(key, defaults, storage) {
  const saved = storage.get(key);
  return isPromise(saved) ? saved.then((v) => loadSettings(key, defaults, v), () => loadSettings(key, defaults, {})) : loadSettings(key, defaults, saved);
}

// packages/toolbar/src/styles.ts
var CSS = (
  /* css */
  `
:host { all: initial; }
* { box-sizing: border-box; }
/* Dark is the default; light applies via data-theme="light", or "system" on a light OS. */
.root {
  --surface: rgba(22, 22, 26, 0.94); --solid: #17171b; --raised: #202026;
  --fg: #f3f3f6; --muted: #9b9ba8; --faint: #66666f;
  --line: rgba(255, 255, 255, 0.08); --line-strong: rgba(255, 255, 255, 0.14); --hover: rgba(255, 255, 255, 0.07);
  --accent: #7b6fff; --accent-hi: #9489ff; --accent-fg: #ffffff;
  --accent-soft: rgba(123, 111, 255, 0.18); --accent-ring: rgba(123, 111, 255, 0.45);
  --pending: #f59e0b; --ack: #0ea5e9; --resolved: #10b981; --dismissed: #9ca3af; --danger: #ef4444;
  --shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.06), 0 2px 4px rgba(0, 0, 0, 0.3), 0 16px 40px -8px rgba(0, 0, 0, 0.6);
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4), 0 4px 12px -2px rgba(0, 0, 0, 0.4);
  --highlight: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  --ease: cubic-bezier(0.2, 0.9, 0.3, 1.1); --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
  color-scheme: dark;
  /* What marks the page (pins, highlights, selections). The user can pick its colour; the toolbar keeps --accent. */
  --mark: var(--accent);
  /* Pins of notes made on a linked site. */
  --linked: #0e8f9b;
  position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;
  font: 13px/1.45 "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--fg);
  -webkit-font-smoothing: antialiased; letter-spacing: -0.005em;
}
.root[data-theme="light"] {
  --surface: rgba(255, 255, 255, 0.9); --solid: #ffffff; --raised: #f6f6f8;
  --fg: #111114; --muted: #6e6e7a; --faint: #a3a3ad;
  --line: rgba(17, 17, 20, 0.08); --line-strong: rgba(17, 17, 20, 0.14); --hover: rgba(17, 17, 20, 0.05);
  --accent: #6457f9; --accent-hi: #7d72ff;
  --accent-soft: rgba(100, 87, 249, 0.12); --accent-ring: rgba(100, 87, 249, 0.35);
  --shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 2px 4px rgba(0, 0, 0, 0.04), 0 12px 32px -6px rgba(17, 17, 40, 0.18);
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.08), 0 2px 8px -2px rgba(17, 17, 40, 0.12);
  --highlight: inset 0 1px 0 rgba(255, 255, 255, 0.7);
  color-scheme: light;
}
@media (prefers-color-scheme: light) {
  .root[data-theme="system"] {
    --surface: rgba(255, 255, 255, 0.9); --solid: #ffffff; --raised: #f6f6f8;
    --fg: #111114; --muted: #6e6e7a; --faint: #a3a3ad;
    --line: rgba(17, 17, 20, 0.08); --line-strong: rgba(17, 17, 20, 0.14); --hover: rgba(17, 17, 20, 0.05);
    --accent: #6457f9; --accent-hi: #7d72ff;
    --accent-soft: rgba(100, 87, 249, 0.12); --accent-ring: rgba(100, 87, 249, 0.35);
    --shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 2px 4px rgba(0, 0, 0, 0.04), 0 12px 32px -6px rgba(17, 17, 40, 0.18);
    --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.08), 0 2px 8px -2px rgba(17, 17, 40, 0.12);
    --highlight: inset 0 1px 0 rgba(255, 255, 255, 0.7);
    color-scheme: light;
  }
}
button { font: inherit; color: inherit; cursor: pointer; }
button:focus-visible, textarea:focus-visible, select:focus-visible, input:focus-visible {
  outline: none; box-shadow: 0 0 0 2px var(--solid), 0 0 0 4px var(--accent-ring);
}
svg { flex: none; display: block; }
[hidden] { display: none !important; }

.glass {
  background: var(--surface); border: 1px solid var(--line);
  -webkit-backdrop-filter: blur(20px) saturate(1.8); backdrop-filter: blur(20px) saturate(1.8);
  box-shadow: var(--shadow), var(--highlight);
}

@keyframes rise { from { opacity: 0; translate: 0 6px; scale: 0.97; } }
@keyframes drop { from { opacity: 0; translate: 0 -6px; scale: 0.97; } }
@keyframes pop { from { opacity: 0; scale: 0.96; } }
/* A new pin drops in with a little spring; a popover grows out of the point it aims at. */
@keyframes pin-in { 0% { opacity: 0; scale: 0.3; } 60% { opacity: 1; scale: 1.12; } 100% { scale: 1; } }
@keyframes grow { from { opacity: 0; scale: 0.92; } }
@keyframes waiting { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--pending) 55%, transparent); } 80%, 100% { box-shadow: 0 0 0 9px transparent; } }
@keyframes fade { from { opacity: 0; } }
@keyframes spin { to { rotate: 360deg; } }
@keyframes march { to { background-position: 16px 0, -16px 100%, 0 -16px, 100% 16px; } }

/* ---------- Dock & bar ---------- */
.dock { position: absolute; display: flex; flex-direction: column; gap: 10px; pointer-events: auto; }
.dock.bottom-right { right: 20px; bottom: 20px; align-items: flex-end; }
.dock.bottom-left { left: 20px; bottom: 20px; align-items: flex-start; }
.dock.top-right { right: 20px; top: 20px; align-items: flex-end; flex-direction: column-reverse; }
.dock.top-left { left: 20px; top: 20px; align-items: flex-start; flex-direction: column-reverse; }

.bar { display: flex; align-items: center; gap: 4px; padding: 5px; border-radius: 14px; }
/* The bar's buttons: rounded rectangles, icon and label, 12.5px. */
.bar .btn { border-radius: 9px; padding: 0 10px; font-size: 12.5px; }
.bar .btn.icon { padding: 0; }
.bar .btn.annotate.on { background: var(--accent); box-shadow: none; }
.bar .btn.annotate.on:hover { background: var(--accent-hi); }
.bar .btn.annotate.on svg { opacity: 1; }
.bar .count { background: var(--line-strong); color: var(--fg); font-size: 10.5px; }
/* Flow: red while recording, with a blinking dot and the time. */
.bar .btn.flow.rec { color: var(--danger); background: color-mix(in srgb, var(--danger) 12%, transparent); }
.bar .btn.flow.rec:hover:not(:disabled) { background: color-mix(in srgb, var(--danger) 20%, transparent); }
.bar .btn.flow.rec svg { opacity: 1; }
.bar .clock { font-variant-numeric: tabular-nums; font-weight: 600; min-width: 3.4ch; text-align: left; }
.rec-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--danger); animation: blink 1.2s ease-in-out infinite; }
@keyframes blink { 50% { opacity: 0.3; } }
/* What Flow records: the chevron next to it opens Video / Video + replay. */
.bar .btn.flow-menu { width: 22px; margin-left: -4px; }
.bar .btn.flow-menu svg { transform: rotate(90deg); }
.bar .btn.flow-menu.replay { color: var(--accent-hi); }
.bar .btn.flow-menu.replay svg { opacity: 1; }
.flow-modes { display: grid; gap: 4px; padding: 4px 6px 8px; }
.flow-mode { all: unset; box-sizing: border-box; display: grid; grid-template-columns: 16px 1fr; gap: 10px; padding: 9px 10px; border-radius: 10px; cursor: pointer; }
.flow-mode:hover { background: var(--hover); }
.flow-mode:focus-visible { outline: 2px solid var(--accent-ring); }
.flow-mode .radio { width: 12px; height: 12px; margin-top: 2px; border-radius: 50%; border: 1.5px solid var(--line-strong); }
.flow-mode.on .radio { border-color: var(--accent); background: radial-gradient(circle, var(--accent) 0 3.5px, transparent 4px); }
.flow-mode .title { display: block; font-weight: 600; font-size: 13px; }
.flow-mode .sub { display: block; color: var(--muted); font-size: 12px; line-height: 1.4; margin-top: 2px; }
@media (prefers-reduced-motion: reduce) { .rec-dot { animation: none; } }

/* Problems while recording: errors, warnings, failed requests. Grey at zero. */
.bar .btn.problem { padding: 0 7px; gap: 4px; color: var(--faint); font-variant-numeric: tabular-nums; font-size: 12px; }
.bar .btn.problem svg { opacity: 0.7; }
.bar .btn.problem.has { font-weight: 600; }
.bar .btn.problem.has svg { opacity: 1; }
.btn.problem.has.k-error, .problem-row.k-error svg { color: var(--danger); }
.btn.problem.has.k-warning, .problem-row.k-warning svg { color: var(--pending); }
.btn.problem.has.k-network, .problem-row.k-network svg { color: #f97316; }
.btn.problem.bump .n { animation: bump 0.5s var(--ease-out); }
@keyframes bump { 30% { scale: 1.45; } }
@media (prefers-reduced-motion: reduce) { .btn.problem.bump .n { animation: none; } }
.problem-tabs { display: flex; gap: 4px; padding: 8px 10px 4px; flex-wrap: wrap; }
.problem-tabs .count { margin-left: 2px; }
.problem-list { padding: 4px 6px 8px; }
.problem-row { display: grid; grid-template-columns: 34px 14px 1fr auto; gap: 8px; align-items: start; padding: 7px 10px; border-radius: 10px; }
.problem-row:hover { background: var(--hover); }
.problem-row .at { color: var(--faint); font-size: 11.5px; font-variant-numeric: tabular-nums; padding-top: 1px; }
.problem-row svg { margin-top: 2px; }
.problem-row .what { min-width: 0; }
.problem-row .msg { font-size: 12.5px; line-height: 1.4; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.problem-row .src { color: var(--muted); font: 11px/1.5 var(--mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.problem-row .times { color: var(--muted); font-size: 11.5px; font-variant-numeric: tabular-nums; }
.problem-row.pick { grid-template-columns: 16px 52px 14px 1fr auto; cursor: pointer; }
.problem-row.pick input { margin: 2px 0 0; accent-color: var(--accent); }
.problem-row.noted { cursor: default; }
.problem-row.noted .msg { color: var(--muted); }
/* A flow's step: its number in a red ring, so it reads apart from ordinary notes. */
.pin.step { box-shadow: 0 0 0 2.5px var(--danger), 0 3px 10px rgba(0, 0, 0, 0.25); }
.flow-steps { display: flex; gap: 8px; margin: 0; font-size: 12.5px; color: var(--muted); }
.flow-steps svg { flex: none; margin-top: 1px; }
.flow-problems { display: flex; gap: 8px; margin: 0; font-size: 12.5px; color: var(--muted); }
.flow-problems svg { flex: none; margin-top: 1px; color: var(--pending); }

/* The form for a recorded flow: title, description, send. */
.flow-form { max-height: min(520px, 80vh); }
.flow-form .panel-head h2 svg { color: var(--danger); }
.flow-form .panel-head .sub { margin-left: auto; color: var(--muted); font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; }
.flow-body { display: grid; gap: 12px; padding: 14px 16px 16px; }
.flow-body .note { padding: 0; }
.flow-body label { display: grid; gap: 6px; }
.flow-body label > span { font-size: 12px; font-weight: 600; color: var(--muted); }
.flow-body input, .flow-body textarea {
  display: block; width: 100%; padding: 9px 12px; font: inherit; font-size: 13.5px; line-height: 1.5; color: inherit;
  background: var(--hover); border: 1px solid var(--line); border-radius: 10px; transition: border-color 0.15s, background-color 0.15s, box-shadow 0.15s;
}
.flow-body textarea { min-height: 96px; max-height: 240px; resize: vertical; }
.flow-body input::placeholder, .flow-body textarea::placeholder { color: var(--faint); }
.flow-body input:focus, .flow-body textarea:focus { outline: none; border-color: var(--accent); background: var(--solid); box-shadow: 0 0 0 3px var(--accent-soft); }
.flow-body input:disabled, .flow-body textarea:disabled { opacity: 0.6; }
.flow-warn, .flow-error, .flow-done { margin: 0; font-size: 12.5px; line-height: 1.45; }
.flow-warn { color: var(--muted); }
.flow-error { color: var(--danger); }
.flow-done { display: flex; gap: 8px; align-items: flex-start; }
.flow-done svg { flex: none; margin-top: 1px; color: var(--resolved); }
.flow-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.flow-actions a.btn { text-decoration: none; }
.flow-side { display: flex; gap: 2px; margin-left: -8px; }
.flow-sends { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; margin-left: auto; }
.flow-form .panel-foot { padding-left: 16px; flex-wrap: wrap; row-gap: 8px; }
button.link { border: 0; padding: 0; margin-left: 4px; background: none; font: inherit; color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.bar .sep { height: 20px; margin: 0 2px; }
/* Narrow windows: icons only; each button keeps its name for screen readers and a tooltip. */
@media (max-width: 760px) { .bar .lbl { display: none; } .bar .btn:not(.icon) { padding: 0 9px; } }
.btn {
  position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 32px; padding: 0 12px; border: 0; border-radius: 999px; background: transparent; white-space: nowrap;
  font-weight: 500; color: var(--fg);
  transition: background-color 0.15s, color 0.15s, opacity 0.15s, scale 0.12s var(--ease);
}
.btn svg { opacity: 0.85; }
.btn:hover:not(:disabled) { background: var(--hover); }
.btn:active:not(:disabled) { scale: 0.96; }
.btn:disabled { opacity: 0.4; cursor: default; }
.btn.icon { width: 32px; padding: 0; }
.btn.sm { height: 28px; padding: 0 10px; font-size: 12.5px; }
.btn.icon.sm { width: 26px; height: 26px; }
.btn.on { background: var(--accent-soft); color: var(--accent); }
.btn.on svg { opacity: 1; }
.btn.primary, .btn.annotate.on {
  background: linear-gradient(180deg, var(--accent-hi), var(--accent)); color: var(--accent-fg);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15), 0 4px 12px -2px var(--accent-ring), inset 0 1px 0 rgba(255, 255, 255, 0.22);
}
.btn.primary:hover:not(:disabled), .btn.annotate.on:hover { background: linear-gradient(180deg, var(--accent-hi), var(--accent-hi)); }
.btn.primary:disabled { box-shadow: none; }
.btn.ghost { color: var(--muted); }
.btn.ghost:hover:not(:disabled) { color: var(--fg); }
.btn.danger { color: var(--danger); }
.btn.danger:hover:not(:disabled) { background: color-mix(in srgb, var(--danger) 12%, transparent); }
.kbd {
  display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: 6px;
  font: 500 11px/1 var(--mono); color: var(--muted); background: var(--hover); border: 1px solid var(--line);
}
.sep { width: 1px; height: 18px; background: var(--line-strong); margin: 0 4px; }
.count {
  min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; font: 600 11px/18px var(--mono); text-align: center;
  background: var(--hover); color: var(--muted);
}
.spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; animation: spin 0.7s linear infinite; }

/* Tooltips on icon-only buttons */
.bar [data-tip]::after {
  content: attr(data-tip); position: absolute; left: 50%; bottom: calc(100% + 10px); translate: -50% 4px;
  padding: 4px 8px; border-radius: 7px; background: var(--fg); color: var(--solid); font-size: 11.5px; font-weight: 500;
  white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity 0.12s, translate 0.12s var(--ease-out);
}
.dock.top-right .bar [data-tip]::after, .dock.top-left .bar [data-tip]::after { bottom: auto; top: calc(100% + 10px); translate: -50% -4px; }
.bar [data-tip]:hover::after { opacity: 1; translate: -50% 0; transition-delay: 0.35s; }
.bar [data-tip][aria-expanded="true"]::after { display: none; }

/* ---------- Panels ---------- */
.panel {
  width: 340px; max-height: min(460px, 70vh); overflow: auto; border-radius: 16px;
  animation: rise 0.22s var(--ease-out); transform-origin: bottom right; overscroll-behavior: contain;
  scrollbar-width: thin; scrollbar-color: var(--line-strong) transparent;
}
.dock.top-right .panel, .dock.top-left .panel { animation-name: drop; }
.panel-head {
  position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 8px; padding: 12px 12px 10px 16px;
  background: var(--surface); -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px); border-bottom: 1px solid var(--line);
}
.panel-head h2 { margin: 0; flex: 1; font-size: 14px; font-weight: 600; letter-spacing: -0.01em; display: flex; align-items: center; gap: 8px; }
.panel-head h2 .count { font-weight: 500; }
.panel h3 {
  margin: 0; padding: 14px 16px 6px; font-size: 11px; font-weight: 600; color: var(--faint);
  text-transform: uppercase; letter-spacing: 0.06em;
}
.list { padding: 4px 6px 6px; }
.row {
  position: relative; display: flex; gap: 10px; align-items: flex-start; width: 100%; padding: 9px 10px;
  border-radius: 10px; transition: background-color 0.12s;
}
.row:hover { background: var(--hover); }
.row .num { flex: none; margin-top: 1px; }
.row .body { flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 0; }
.row .body::before { content: ""; position: absolute; inset: 0; border-radius: inherit; }
.row .comment { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
.row .meta { display: flex; align-items: center; gap: 6px; margin-top: 2px; color: var(--muted); font-size: 12px; min-width: 0; }
.row .meta span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row .meta .warn { color: var(--pending); flex: none; }
.row .del { position: relative; opacity: 0; color: var(--muted); }
.row:hover .del, .row .del:focus-visible { opacity: 1; }
.row .del:hover { color: var(--danger); }
.row.detached { opacity: 0.7; }
.dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); }
.empty { padding: 28px 24px; color: var(--muted); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.empty .glyph { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: var(--accent-soft); color: var(--accent); }
.empty strong { color: var(--fg); font-weight: 600; }
.note { padding: 0 16px 6px; color: var(--muted); font-size: 12px; }
.downloads { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 8px 8px 8px 16px; border-top: 1px solid var(--line); color: var(--faint); font-size: 12px; }
.downloads > span { margin-right: 4px; }
.btn.claude { position: relative; }
.btn.claude .cdot { position: absolute; top: 5px; right: 5px; width: 7px; height: 7px; border-radius: 50%; border: 1.5px solid var(--surface); background: var(--faint); }
.btn.claude:not(.icon) .cdot { position: static; border: 0; margin-left: -2px; }
.btn.claude .cdot.on { background: var(--resolved); }
.btn.claude .cdot.idle { background: var(--ack); }
.btn.claude .cdot.warn { background: var(--danger); }
.claude-help { padding: 4px 16px 10px; color: var(--muted); font-size: 12.5px; line-height: 1.5; }
.claude-help p { margin: 0 0 8px; }
.claude-help ol { margin: 0 0 8px; padding-left: 18px; }
.claude-help code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; padding: 1px 4px; border-radius: 4px; background: var(--hover); color: var(--fg); }
.pair-row { display: flex; gap: 6px; }
.pair-row .pair-code { flex: 1; min-width: 0; height: 30px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line-strong); background: var(--surface); color: var(--fg); font: 13px ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.04em; }
.pair-error { color: var(--danger); margin: 8px 0 0; }
.claude-help .claude-hint { color: var(--faint); font-size: 11.5px; }
.claude-help .claude-hint code { word-break: break-all; }
.claude-help .paired { display: flex; align-items: flex-start; gap: 10px; padding: 10px; margin-bottom: 8px; border-radius: 8px; background: var(--accent-soft); }
.claude-help .paired .cdot { flex: none; width: 8px; height: 8px; margin-top: 5px; border-radius: 50%; background: var(--resolved); }
.session-text { display: grid; gap: 1px; font-size: 12.5px; }
.session-text strong { color: var(--fg); font-weight: 600; }
.session-text span { color: var(--faint); font-size: 11.5px; }
.import-empty { display: flex; align-items: center; gap: 4px; margin-top: 8px; color: var(--faint); font-size: 12px; }
.meta .imported { color: var(--faint); }
.downloads .spinner { margin-right: 4px; }
.panel-foot { position: sticky; bottom: 0; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 8px 8px 16px; border-top: 1px solid var(--line); background: var(--surface); -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px); color: var(--faint); font-size: 12px; }

/* Settings */
/* Annotation colour: pin-shaped swatches, the chosen one ringed. */
.field.colors { flex-direction: column; align-items: stretch; gap: 8px; }
.swatches { display: flex; gap: 8px; flex-wrap: wrap; }
.swatch { width: 20px; height: 20px; padding: 0; border-radius: 10px 10px 10px 3px; border: 2px solid #fff; background: var(--c); box-shadow: 0 0 0 1px var(--line-strong); }
.swatch[aria-checked="true"] { box-shadow: 0 0 0 2px var(--solid), 0 0 0 4px var(--c); }
.swatch:focus-visible { box-shadow: 0 0 0 2px var(--solid), 0 0 0 4px var(--accent-ring); }
.field { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 7px 16px; min-height: 40px; }
.field > span, .field label > span:first-child { font-weight: 500; }
.field label { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; cursor: pointer; }
.field .sub { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 12px; font-weight: 400; margin-top: 1px; }
.field .sub .dot.ok { background: var(--resolved); box-shadow: 0 0 0 3px color-mix(in srgb, var(--resolved) 20%, transparent); }
.field .sub .dot.off { background: var(--danger); }
.select { position: relative; }
.select select {
  appearance: none; -webkit-appearance: none; font: inherit; font-weight: 500; color: inherit; cursor: pointer;
  height: 30px; padding: 0 30px 0 10px; border-radius: 9px; background: var(--hover); border: 1px solid var(--line);
}
.select select option { background: var(--solid); color: var(--fg); }
.select svg { position: absolute; right: 9px; top: 50%; translate: 0 -50%; pointer-events: none; color: var(--muted); rotate: 90deg; }
.keycap {
  height: 30px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--line); background: var(--hover);
  font: 500 12px/1 var(--mono); transition: border-color 0.15s, background-color 0.15s;
}
.keycap:hover { border-color: var(--line-strong); }
.keycap.recording { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); animation: pop 0.2s var(--ease); }
input[type="checkbox"].switch {
  appearance: none; -webkit-appearance: none; flex: none; position: relative; width: 36px; height: 22px; margin: 0;
  border-radius: 11px; background: var(--line-strong); cursor: pointer; transition: background-color 0.2s;
}
input[type="checkbox"].switch::after {
  content: ""; position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25); transition: translate 0.22s var(--ease);
}
input[type="checkbox"].switch:checked { background: var(--accent); }
input[type="checkbox"].switch:checked::after { translate: 14px 0; }

/* ---------- Overlay ---------- */
.highlight {
  position: absolute; left: 0; top: 0; border: 1.5px solid var(--mark); background: color-mix(in srgb, var(--mark) 9%, transparent); border-radius: 6px; pointer-events: none;
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--mark) 12%, transparent), 0 8px 24px -8px color-mix(in srgb, var(--mark) 45%, transparent);
  transition: translate 0.09s var(--ease-out), width 0.09s var(--ease-out), height 0.09s var(--ease-out);
}
.selected { position: absolute; left: 0; top: 0; border: 1.5px dashed var(--mark); background: color-mix(in srgb, var(--mark) 6%, transparent); border-radius: 4px; pointer-events: none; }
.label {
  position: absolute; left: 0; top: 0; height: 20px; padding: 0 9px; border-radius: 999px; background: var(--mark); color: #fff;
  font: 600 11px/20px var(--mono); white-space: nowrap; pointer-events: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25), 0 4px 12px -4px color-mix(in srgb, var(--mark) 70%, transparent);
}
.area {
  position: absolute; left: 0; top: 0; border-radius: 4px; background-color: color-mix(in srgb, var(--mark) 14%, transparent); pointer-events: none;
  background-image:
    linear-gradient(90deg, var(--mark) 50%, transparent 0), linear-gradient(90deg, var(--mark) 50%, transparent 0),
    linear-gradient(0deg, var(--mark) 50%, transparent 0), linear-gradient(0deg, var(--mark) 50%, transparent 0);
  background-repeat: repeat-x, repeat-x, repeat-y, repeat-y; background-size: 8px 1.5px, 8px 1.5px, 1.5px 8px, 1.5px 8px;
  background-position: 0 0, 0 100%, 0 0, 100% 0; animation: march 0.6s linear infinite;
}
.chip { display: flex; gap: 6px; align-items: center; padding: 5px 5px 5px 12px; border-radius: 999px; pointer-events: auto; animation: rise 0.2s var(--ease-out); }
.chip > svg { color: var(--mark); }
.chip > span { margin-right: 4px; color: var(--muted); }
.chip > span b { color: var(--fg); font-weight: 600; }

/* ---------- Text notes ---------- */
/* The words a text note is about: a soft highlight with an underline, stronger while its note is open. */
.mark {
  position: absolute; left: 0; top: 0; pointer-events: none; border-radius: 3px 2px 4px 2px;
  /* A highlighter stroke over the lower part of the line, slightly rough at the ends. */
  background: linear-gradient(to bottom, transparent 42%, color-mix(in srgb, var(--mark) 26%, transparent) 42%, color-mix(in srgb, var(--mark) 32%, transparent) 92%, transparent 92%);
  transition: background 0.2s;
}
.mark.on { background: color-mix(in srgb, var(--mark) 24%, transparent); box-shadow: inset 0 -2px 0 var(--mark); }
/* The Comment button over selected text. */
.ask {
  position: absolute; left: 0; top: 0; display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px 0 10px;
  border-radius: 999px; font-weight: 600; pointer-events: auto; animation: pop 0.15s var(--ease-out);
}
.ask svg { color: var(--mark); }
.ask:hover { background: var(--solid); }
@media (prefers-reduced-motion: reduce) { .ask { animation: none; } }

/* ---------- Pins ---------- */
.pin {
  --tone: var(--mark);
  position: absolute; left: 0; top: 0; width: 24px; height: 24px; padding: 0; border-radius: 12px 12px 12px 3px; border: 2px solid #fff;
  /* Lit from the top left, a shade deeper at the tip that points at the element. */
  background: linear-gradient(140deg, color-mix(in srgb, var(--tone), #fff 22%) 0%, var(--tone) 45%, color-mix(in srgb, var(--tone), #000 14%) 100%);
  color: #fff; font: 700 11px/1 var(--mono); font-variant-numeric: tabular-nums; text-shadow: 0 1px 1px rgba(0, 0, 0, 0.25);
  display: grid; place-items: center; pointer-events: auto;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 14px -4px color-mix(in srgb, var(--tone) 70%, transparent);
  transition: scale 0.18s var(--ease), transform 0.18s var(--ease), box-shadow 0.18s;
  animation: pin-in 0.42s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.pin:hover {
  scale: 1.12; transform: translateY(-1px);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 1px 2px rgba(0, 0, 0, 0.3), 0 10px 22px -6px color-mix(in srgb, var(--tone) 85%, transparent);
}
/* A note made on a linked site (staging's, on localhost): its own colour while a draft, and a dashed rim always. */
.pin.linked { --tone: var(--linked); border-style: dashed; }
/* Status tints the pin; the gradient and glow follow. */
.pin.s-pending { --tone: var(--pending); animation: pin-in 0.42s cubic-bezier(0.34, 1.56, 0.64, 1), waiting 2.4s ease-out 0.5s infinite; }
.pin.s-acknowledged { --tone: var(--ack); }
.pin.s-resolved { --tone: var(--resolved); }
.pin.s-dismissed { --tone: var(--dismissed); }
/* Filed in a tracker: a small green dot on the shoulder. */
.pin.filed::after {
  content: ""; position: absolute; top: -4px; right: -4px; width: 9px; height: 9px; border-radius: 50%;
  background: var(--resolved); border: 2px solid #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}
/* Claude is working on it: a ring turns around the pin. */
.pin.working::before {
  content: ""; position: absolute; inset: -6px; border-radius: 50%; pointer-events: none;
  border: 2px solid color-mix(in srgb, var(--tone) 22%, transparent); border-top-color: var(--tone); border-right-color: var(--tone);
  animation: spin 0.9s linear infinite;
}
/* Claude is waiting on the user: a question mark on the shoulder, and the pin calls for attention. */
.pin.asking { animation: pin-in 0.42s cubic-bezier(0.34, 1.56, 0.64, 1), asking 1.6s ease-out 0.4s infinite; }
.pin.asking::before {
  content: "?"; position: absolute; top: -7px; right: -7px; width: 15px; height: 15px; border-radius: 50%;
  display: grid; place-items: center; font: 800 10px/1 system-ui, sans-serif; color: #1a1206; text-shadow: none;
  background: var(--pending); border: 2px solid #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}
@keyframes asking {
  0% { box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0 0 0 color-mix(in srgb, var(--pending) 65%, transparent); }
  100% { box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 0 0 10px transparent; }
}
@media (prefers-reduced-motion: reduce) {
  .pin, .pin.s-pending, .pin.asking { animation: none; } .pin:hover { transform: none; }
  /* Still shows work in progress, without motion: a dashed ring. */
  .pin.working::before { animation: none; border-style: dashed; border-color: var(--tone); }
}
/* The element (or words) a hovered pin is about. */
.focus {
  position: absolute; left: 0; top: 0; pointer-events: none; border-radius: 7px;
  border: 1.5px solid color-mix(in srgb, var(--mark) 85%, transparent);
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--mark) 14%, transparent);
  animation: fade 0.15s ease-out;
}
.num { width: 22px; height: 22px; border-radius: 7px; background: var(--accent); color: #fff; font: 700 11px/1 var(--mono); display: grid; place-items: center; }
:not(.pin).s-pending { background: var(--pending); }
:not(.pin).s-acknowledged { background: var(--ack); }
:not(.pin).s-resolved { background: var(--resolved); }
:not(.pin).s-dismissed { background: var(--dismissed); }

/* ---------- Popover ---------- */
.popover {
  --tail-x: 24px;
  position: absolute; left: 0; top: 0; width: 340px; padding: 6px; border-radius: 16px; pointer-events: auto;
  transform-origin: var(--tail-x) top; animation: grow 0.22s var(--ease-out);
}
.popover.above { transform-origin: var(--tail-x) bottom; }
/* The pointer at the element: a small rotated square in the card's own colours. */
.popover::before {
  content: ""; position: absolute; left: calc(var(--tail-x) - 7px); top: -7px; width: 13px; height: 13px; rotate: 45deg;
  background: var(--surface); border: 1px solid var(--line); border-right: 0; border-bottom: 0; border-radius: 3px 0 0 0;
  -webkit-backdrop-filter: blur(20px) saturate(1.8); backdrop-filter: blur(20px) saturate(1.8);
}
.popover.above::before { top: auto; bottom: -7px; rotate: 225deg; }
.popover.centered::before { display: none; }
.popover.docked { transform-origin: right center; animation: grow 0.22s var(--ease-out); }
@media (prefers-reduced-motion: reduce) { .popover { animation: none; } }
.popover .head { display: flex; align-items: flex-start; gap: 10px; padding: 8px 8px 10px; }
.popover .kind { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: color-mix(in srgb, var(--mark) 16%, transparent); color: var(--mark); }
/* A saved note's header carries a small copy of its pin. */
.popover .kind.pinned {
  --tone: var(--mark); width: 26px; height: 26px; margin: 2px 2px 0; border-radius: 13px 13px 13px 4px; color: #fff; font: 700 11.5px/1 var(--mono);
  background: linear-gradient(140deg, color-mix(in srgb, var(--tone), #fff 22%), var(--tone) 45%, color-mix(in srgb, var(--tone), #000 14%));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 4px 10px -4px color-mix(in srgb, var(--tone) 80%, transparent);
}
.popover .kind.pinned.s-pending { --tone: var(--pending); }
.popover .kind.pinned.s-acknowledged { --tone: var(--ack); }
.popover .kind.pinned.s-resolved { --tone: var(--resolved); }
.popover .kind.pinned.s-dismissed { --tone: var(--dismissed); }
.popover .titles { flex: 1; min-width: 0; }
.popover .title { font-weight: 600; font-size: 13.5px; letter-spacing: -0.015em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.popover .sub { color: var(--muted); font: 11.5px/1.5 var(--mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.popover .status {
  flex: none; display: inline-flex; align-items: center; gap: 6px; height: 22px; padding: 0 8px; border-radius: 999px;
  font-size: 11.5px; font-weight: 500; color: var(--muted); background: var(--hover);
}
.popover .status i { width: 7px; height: 7px; border-radius: 50%; background: var(--mark); }
.popover .status i.s-pending { background: var(--pending); }
.popover .status i.s-acknowledged { background: var(--ack); }
.popover .status i.s-resolved { background: var(--resolved); }
.popover .status i.s-dismissed { background: var(--dismissed); }
.compose { position: relative; }
.popover textarea {
  display: block; width: 100%; min-height: 88px; max-height: 240px; resize: vertical; padding: 11px 13px 28px; font: inherit; font-size: 13.5px; line-height: 1.55; color: inherit;
  background: var(--hover); border: 1px solid var(--line); border-radius: 12px; transition: border-color 0.15s, background-color 0.15s, box-shadow 0.15s;
}
.popover textarea::placeholder { color: var(--faint); }
.popover textarea:focus { outline: none; border-color: var(--mark); background: var(--solid); box-shadow: 0 0 0 3px color-mix(in srgb, var(--mark) 18%, transparent); }
.popover textarea[readonly] { min-height: 0; padding-bottom: 10px; background: transparent; border-color: transparent; resize: none; }
.compose .hint { position: absolute; right: 10px; bottom: 7px; display: flex; gap: 4px; align-items: center; color: var(--faint); font-size: 11px; pointer-events: none; }
.compose .hint .kbd { height: 17px; padding: 0 4px; font-size: 10.5px; }
/*
 * A teammate's issue: outlined, labelled with its issue number, so it reads as someone else's.
 * Its look says who has it: free to pick (dashed), picked by a teammate (blue, with their
 * initials), picked by the user (filled, with theirs), done (faded, with a check).
 */
/* Several notes on one spot: a round badge with their count, as a small stack. Clicking it opens the stack. */
.pin.cluster {
  border-radius: 50%; font-size: 11.5px;
  box-shadow: 3px -3px 0 -1px color-mix(in srgb, var(--tone), #fff 35%), 3px -3px 0 1px #fff,
    inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 14px -4px color-mix(in srgb, var(--tone) 70%, transparent);
}
.pin.cluster:hover { scale: 1.12; }
.pin.team {
  width: auto; min-width: 24px; padding: 0 7px; display: inline-flex; align-items: center; gap: 4px;
  background: var(--solid); color: var(--fg); border-color: var(--tone); text-shadow: none;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 14px -6px color-mix(in srgb, var(--tone) 60%, transparent);
}
.pin.team[data-who], .pin.team.done { padding-left: 2px; }
.pin.team[data-who]::before, .pin.team.done::before {
  content: attr(data-who); flex: none; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center;
  font: 700 8px/1 system-ui, sans-serif; letter-spacing: -0.02em; color: #fff; background: var(--tone);
}
.pin.team.free { color: var(--mark); border-style: dashed; }
.pin.team.taken { --tone: var(--ack); }
.pin.team.mine {
  color: #fff; border-color: #fff; text-shadow: 0 1px 1px rgba(0, 0, 0, 0.25);
  background: linear-gradient(140deg, color-mix(in srgb, var(--tone), #fff 22%) 0%, var(--tone) 45%, color-mix(in srgb, var(--tone), #000 14%) 100%);
}
.pin.team.mine[data-who]::before { background: #fff; color: var(--tone); }
.pin.team.done { --tone: var(--resolved); opacity: 0.6; }
.pin.team.done::before { content: "\u2713"; font-size: 10px; }
.pin.team.done:hover { opacity: 1; }
/* Deployed, waiting for its reporter: amber. The reporter's own get a ring, as theirs to check. */
.pin.team.review, .pin.review { --tone: var(--pending); }
.pin.review.check:not(.team) { box-shadow: 0 0 0 3px color-mix(in srgb, var(--pending) 35%, transparent), 0 6px 14px -6px color-mix(in srgb, var(--pending) 60%, transparent); }
.popover .team-flow { display: grid; gap: 4px; margin: 4px 0 2px; }
.pin.team.review.check { box-shadow: 0 0 0 3px color-mix(in srgb, var(--pending) 35%, transparent), 0 6px 14px -6px color-mix(in srgb, var(--pending) 60%, transparent); }
.popover textarea.team-reason { margin: 4px 8px; width: calc(100% - 16px); }
.popover .kind.team { background: var(--hover); color: var(--muted); }
.popover .team-who { color: var(--fg); font-weight: 600; }
.popover .team-comment { padding: 2px 8px 10px; font-size: 13.5px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.popover .team-lines { display: grid; gap: 2px; margin: 0 8px 4px; padding: 8px 10px; border-radius: 9px; background: var(--hover); color: var(--muted); font-size: 12px; }
.popover .team-lines b { color: var(--fg); font-family: var(--mono); }
.popover a.btn { text-decoration: none; }
.popover .team-hint { margin: 2px 8px 4px; color: var(--muted); font-size: 12px; line-height: 1.45; }
.pin-key {
  position: absolute; top: 0; left: 0; pointer-events: auto; display: inline-flex; align-items: center; gap: 5px; padding: 1px 8px 1px 6px; border-radius: 999px;
  font: 600 10.5px/1.6 var(--mono); color: var(--fg); background: var(--solid); border: 1px solid var(--line-strong);
  box-shadow: var(--shadow-sm); text-decoration: none; white-space: nowrap; animation: fade 0.2s ease-out;
}
.pin-key::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--resolved); }
.pin-key:hover { color: var(--mark); border-color: var(--mark); }
.popover .shot { display: grid; gap: 6px; margin: 8px 0 0; }
.popover .shot-view {
  display: block; width: 100%; height: 150px; padding: 0; border-radius: 9px; border: 1px solid var(--line);
  background-color: var(--raised); background-repeat: no-repeat; cursor: zoom-in;
}
.popover .shot-view:focus-visible { outline: 2px solid var(--accent-ring); outline-offset: 2px; }
.popover .shot .btn { justify-self: start; }
.popover .shot-more { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.popover .shot-more .shot-view { height: 52px; border-radius: 8px; }
.popover .note-fields { display: grid; gap: 8px; margin: 10px 0 0; padding: 10px 12px; border-radius: 11px; background: var(--hover); }
.popover .nf-select { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 4px 10px; font-size: 12.5px; color: var(--muted); }
.popover .nf-select .select { min-width: 0; }
.popover .nf-select select { width: 100%; }
.popover .nf-error { grid-column: 2; color: var(--danger); font-size: 11.5px; }
.popover .nf-check { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--fg); cursor: pointer; }
.popover .nf-check input { accent-color: var(--accent); width: 15px; height: 15px; margin: 0; }
.popover .confirm-box {
  margin: 10px 0 0; padding: 10px 12px; border-radius: 11px; display: grid; gap: 10px;
  background: color-mix(in srgb, var(--danger) 10%, transparent); border: 1px solid color-mix(in srgb, var(--danger) 40%, transparent);
}
.popover .confirm-box .actions { margin: 0; }
.popover .confirm-text { font-size: 13px; line-height: 1.5; }
.btn.danger-solid { color: #fff; background: var(--danger); }
.btn.danger-solid:hover:not(:disabled) { background: color-mix(in srgb, var(--danger), #000 12%); }
.popover .filed { margin: 8px 0 0; color: var(--muted); font-size: 12px; }
.popover .filed a { color: var(--accent-hi); font-family: var(--mono); margin-right: 6px; }
.popover .elsewhere { margin: 0 0 8px; color: var(--muted); font-size: 12px; }
.popover .elsewhere a { color: var(--accent-hi); font-family: var(--mono); overflow-wrap: anywhere; }
.bar .badge {
  align-self: center; margin: 0 4px 0 2px; padding: 1px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); border: 1px solid var(--line-strong);
}
.bar .badge.env-prod { color: #fff; background: var(--danger); border-color: transparent; }
.bar .badge.env-staging { color: #1a1206; background: var(--pending); border-color: transparent; }
.btn.wide { width: 100%; justify-content: flex-start; }
.popover .reply-box { margin: 6px 0 0; padding: 10px 12px; border-radius: 11px; background: var(--accent-soft); }
.popover .status.asking { color: #1a1206; background: var(--pending); }
.popover .status.asking i { background: #1a1206; }
.popover .ask-box {
  margin: 6px 0 0; padding: 10px 12px; border-radius: 11px; display: grid; gap: 8px;
  background: color-mix(in srgb, var(--pending) 14%, transparent); border: 1px solid color-mix(in srgb, var(--pending) 45%, transparent);
}
.popover .ask-box .reply-head { margin: 0; color: color-mix(in srgb, var(--pending), var(--fg) 35%); }
/* A long question scrolls inside the card, which stays within the window. */
.popover .ask-text { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 13px; line-height: 1.5; max-height: min(240px, 32vh); overflow-y: auto; overscroll-behavior: contain; padding-right: 2px; }
.popover .ask-detail {
  margin: 0; max-height: 120px; overflow: auto; padding: 7px 9px; border-radius: 8px; background: var(--hover);
  font: 11.5px/1.5 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere;
}
.popover .ask-options { display: flex; flex-wrap: wrap; gap: 6px; }
.popover .ask-input { display: flex; gap: 6px; }
.popover .ask-input input {
  flex: 1; min-width: 0; height: 30px; padding: 0 10px; font: inherit; font-size: 13px; color: inherit;
  background: var(--solid); border: 1px solid var(--line); border-radius: 8px;
}
.popover .ask-input input:focus { outline: none; border-color: var(--mark); box-shadow: 0 0 0 3px color-mix(in srgb, var(--mark) 18%, transparent); }
.popover .ask-actions { display: flex; align-items: center; gap: 6px; }
.popover .ask-hint { flex: 1; color: var(--muted); font-size: 11.5px; }
.popover .reply { white-space: pre-wrap; max-height: min(200px, 28vh); overflow-y: auto; overscroll-behavior: contain; }
.popover .thread { margin: 6px 0 0; display: grid; gap: 6px; max-height: 220px; overflow-y: auto; overscroll-behavior: contain; padding: 2px; }
.popover .msg { display: grid; gap: 2px; padding: 7px 10px; border-radius: 10px; max-width: 88%; font-size: 13px; line-height: 1.45; }
.popover .msg.agent { justify-self: start; background: var(--accent-soft); border-top-left-radius: 3px; }
.popover .msg.developer { justify-self: end; background: var(--hover); border-top-right-radius: 3px; }
.popover .msg-who { display: flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; }
.popover .msg.agent .msg-who { color: var(--accent); }
.popover .msg-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.popover .followup { margin: 8px 0 0; }
/* Improve: the model's draft, confirmed by the tester; and the ticket fields form. */
.popover .imp-row { display: flex; align-items: center; gap: 4px; margin: 6px 0 0; }
.popover .imp-row .imp-btn svg { color: var(--accent); }
.popover .imp-note { color: var(--faint); font-size: 11px; }
.popover .imp-card { display: grid; gap: 8px; padding: 10px 12px; border-radius: 12px; background: var(--accent-soft); border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent); }
.popover .imp-card .reply-head { margin: 0; }
.popover .imp-card .actions { padding: 2px 0 0; }
.popover .imp-card.error { background: color-mix(in srgb, var(--danger) 10%, transparent); border-color: color-mix(in srgb, var(--danger) 40%, transparent); }
.popover .imp-card.error .reply-head { color: var(--danger); }
.popover .imp-card.view { margin: 6px 0 0; background: var(--hover); border-color: var(--line); }
.popover .imp-skel { display: grid; gap: 6px; }
.popover .imp-skel i { display: block; height: 10px; border-radius: 5px; background: color-mix(in srgb, var(--accent) 22%, transparent); animation: imp-pulse 1.2s ease-in-out infinite; }
.popover .imp-skel i:nth-child(2) { width: 80%; animation-delay: 0.15s; }
.popover .imp-skel i:nth-child(3) { width: 55%; animation-delay: 0.3s; }
@keyframes imp-pulse { 50% { opacity: 0.45; } }
@media (prefers-reduced-motion: reduce) { .popover .imp-skel i { animation: none; } }
.popover .imp-title { font-weight: 600; font-size: 13.5px; line-height: 1.4; overflow-wrap: anywhere; }
.popover .imp-text { font-size: 13px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.popover .imp-ea { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 3px 10px; margin: 0; font-size: 12.5px; line-height: 1.45; }
.popover .imp-ea dt { color: var(--muted); font-weight: 600; }
.popover .imp-ea dd { margin: 0; overflow-wrap: anywhere; }
.popover .imp-steps { margin: 0; padding-left: 20px; font-size: 12.5px; line-height: 1.45; max-height: 120px; overflow-y: auto; }
.popover .imp-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.popover .imp-chip { position: relative; display: inline-flex; align-items: center; }
.popover .imp-chip select.imp-sev {
  appearance: none; height: 24px; padding: 0 24px 0 10px; border-radius: 999px; font: 600 11.5px/1 inherit; color: var(--fg);
  background: var(--solid); border: 1px solid var(--line-strong); cursor: pointer;
}
.popover .imp-chip select.imp-sev:focus-visible { outline: 2px solid var(--accent-ring); outline-offset: 1px; }
.popover .imp-chip svg { position: absolute; right: 8px; pointer-events: none; color: var(--muted); rotate: 90deg; }
.popover .imp-type { display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: 999px; font-size: 11.5px; color: var(--muted); background: var(--hover); }
.popover .imp-orig { color: var(--muted); font-size: 12px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; max-height: 72px; overflow-y: auto; }
.popover .imp-orig b { font-weight: 600; }
.popover .imp-privacy { color: var(--faint); font-size: 11px; }
.popover .imp-missing, .popover .rf-missing { color: var(--danger); font-size: 11.5px; }
.popover .rf-missing { margin: 6px 2px 0; }
.popover .imp-question { display: grid; gap: 6px; padding: 8px 10px; border-radius: 9px; background: var(--solid); border: 1px solid var(--line); }
.popover .imp-q { font-size: 13px; font-weight: 500; line-height: 1.45; }
.popover .imp-opts { display: flex; flex-wrap: wrap; gap: 6px; }
.popover .report-form { display: grid; gap: 8px; margin: 8px 0 0; padding: 10px 12px; border-radius: 11px; background: var(--hover); }
.popover .rf-row { display: grid; gap: 4px; font-size: 12px; color: var(--muted); }
.popover .rf-row .req, .popover .nf-select .req { color: var(--danger); font-style: normal; }
.popover .report-form textarea, .popover .report-form input[type="text"] {
  min-height: 0; padding: 6px 9px; font: inherit; font-size: 13px; line-height: 1.45; color: var(--fg);
  background: var(--solid); border: 1px solid var(--line); border-radius: 8px; resize: vertical;
}
.popover .report-form input[type="text"] { height: 30px; }
.popover .report-form textarea:focus, .popover .report-form input[type="text"]:focus { outline: none; border-color: var(--mark); box-shadow: 0 0 0 3px color-mix(in srgb, var(--mark) 18%, transparent); }
.popover .rf-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.popover .rf-help { color: var(--muted); font-size: 11.5px; line-height: 1.4; }
.popover .reply-head { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; font-size: 11px; font-weight: 600; color: var(--accent); text-transform: uppercase; letter-spacing: 0.05em; }
.actions { display: flex; justify-content: flex-end; align-items: center; gap: 6px; padding: 8px 2px 2px; }
.actions .spacer { flex: 1; }
.actions.two-rows { flex-direction: column; align-items: stretch; gap: 6px; }
.actions-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.actions-row.main > .btn { flex: 1 1 0; min-width: 0; justify-content: center; }
.actions-row.main > .btn > span:last-child, .actions-row.main > .btn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ---------- Agent question alert, at the right side: top, or bottom when the pin is below ---------- */
@keyframes slide-in { from { opacity: 0; translate: 16px 0; } }
.edge-alert {
  position: absolute; right: 16px; width: min(360px, calc(100vw - 32px)); display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px 10px;
  padding: 11px 11px 10px 12px; border-radius: 14px; pointer-events: auto; animation: slide-in 0.25s var(--ease-out);
  border-color: color-mix(in srgb, var(--pending) 55%, transparent);
  box-shadow: inset 3px 0 0 var(--pending), var(--shadow);
}
.edge-alert.top { top: 16px; }
.edge-alert.bottom { bottom: 16px; }
.edge-alert.top.near-dock { top: 72px; }
.edge-alert.bottom.near-dock { bottom: 72px; }
.edge-alert .ea-icon { flex: none; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 8px; background: var(--pending); color: #1a1206; }
.edge-alert .ea-body { flex: 1; min-width: 0; }
.edge-alert .ea-title { font-weight: 600; font-size: 13px; line-height: 1.35; }
.edge-alert .ea-where { color: var(--muted); font-weight: 400; }
.edge-alert .ea-more { margin-left: 6px; padding: 0 6px; border-radius: 999px; background: var(--hover); color: var(--muted); font-size: 11px; font-weight: 500; white-space: nowrap; }
.edge-alert .ea-text {
  margin-top: 3px; color: var(--muted); font-size: 12.5px; line-height: 1.45; overflow-wrap: anywhere;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.edge-alert .ea-actions { width: 100%; display: flex; justify-content: flex-end; align-items: center; gap: 6px; }
.edge-alert [data-action="dismiss-ask"] { position: absolute; top: 7px; right: 7px; }
.edge-alert .ea-body { padding-right: 26px; }
.edge-alert .ea-arrow { display: inline-grid; }
.edge-alert .ea-arrow.top { rotate: 180deg; }

/* ---------- Toast ---------- */
.toast {
  position: absolute; left: 50%; bottom: 84px; translate: -50% 0; display: flex; align-items: center; gap: 8px;
  max-width: min(480px, calc(100vw - 32px)); padding: 9px 14px 9px 10px; border-radius: 999px;
  background: var(--fg); color: var(--solid); font-weight: 500; box-shadow: var(--shadow); pointer-events: auto;
  animation: rise 0.25s var(--ease);
}
.toast svg { padding: 3px; width: 20px; height: 20px; border-radius: 50%; background: var(--resolved); color: #fff; }
.toast.error svg { background: var(--danger); }

@media (prefers-reduced-motion: reduce) {
  .root *, .root *::before, .root *::after { animation: none !important; transition: none !important; }
}
/* ---------- Note menu (\u22EF in a card's header) ---------- */
.popover .menu-wrap { position: relative; flex: none; margin: -2px -2px 0 -4px; }
.popover .btn.more { color: var(--muted); }
/* The quick check: empty while being fixed, half filled once deployed (in review), filled when done. */
.popover .btn.quick-check { flex: none; width: 26px; min-width: 26px; padding: 0; margin-top: -2px; }
.popover .btn.quick-check:disabled { opacity: 1; cursor: default; }
.quick-check .qc {
  flex: none; box-sizing: border-box; display: grid; place-items: center; width: 18px; height: 18px; aspect-ratio: 1; border-radius: 50%;
  border: 1.5px solid var(--line-strong); color: var(--muted); transition: background 0.2s, border-color 0.2s, color 0.2s;
}
.quick-check:hover:not(:disabled) .qc { border-color: var(--resolved); color: var(--resolved); }
.quick-check.half .qc { border-color: var(--pending); color: var(--fg); background: linear-gradient(90deg, color-mix(in srgb, var(--pending) 70%, transparent) 50%, transparent 50%); }
.quick-check.half:hover:not(:disabled) .qc { border-color: var(--resolved); background: linear-gradient(90deg, color-mix(in srgb, var(--resolved) 70%, transparent) 50%, transparent 50%); color: var(--fg); }
.quick-check.full .qc { border-color: var(--resolved); background: var(--resolved); color: #fff; }
.popover .btn.more:hover:not(:disabled), .popover .btn.more.on { color: var(--fg); }
.note-menu {
  position: absolute; right: 0; top: calc(100% + 4px); z-index: 5; width: 248px; padding: 4px; border-radius: 12px;
  background: var(--solid); border: 1px solid var(--line-strong); box-shadow: var(--shadow);
  transform-origin: top right; animation: grow 0.14s var(--ease-out);
}
@media (prefers-reduced-motion: reduce) { .note-menu { animation: none; } }
.note-menu .mi {
  display: flex; align-items: center; gap: 9px; width: 100%; min-height: 32px; padding: 6px 9px; border: 0; border-radius: 8px;
  background: transparent; color: var(--fg); font-family: inherit; font-size: 12.5px; font-weight: 500; line-height: 1.3; text-align: left; cursor: pointer;
}
.note-menu .mi svg { flex: none; opacity: 0.8; }
.note-menu .mi .mi-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.note-menu .mi:hover:not(:disabled), .note-menu .mi:focus-visible, .note-menu .mi.on { background: var(--hover); outline: none; }
.note-menu .mi:disabled { opacity: 0.45; cursor: default; }
.note-menu .mi.on:disabled { opacity: 1; }
.note-menu .mi.danger { color: var(--danger); }
.note-menu .mi-sep { height: 1px; margin: 4px 6px; background: var(--line); }
.note-menu .mi.back { color: var(--muted); font-weight: 600; }
.note-menu .mi.back + * { border-top: 1px solid var(--line); margin-top: 4px; padding-top: 4px; }
.note-menu .mi-note { display: flex; align-items: center; gap: 8px; padding: 6px 9px; color: var(--muted); font-size: 12px; line-height: 1.45; }
.note-menu .mi-note b { color: var(--fg); font-weight: 600; margin-left: -4px; }
.note-menu .mi-note.small { font-size: 11.5px; border-top: 1px solid var(--line); margin-top: 4px; padding-top: 8px; }
.note-menu .mi-note.err { color: var(--danger); }
.note-menu .dot { flex: none; width: 8px; height: 8px; margin: 0 3px; border-radius: 50%; background: var(--dismissed); }
.note-menu .dot.st-todo { background: var(--dismissed); }
.note-menu .dot.st-progress { background: var(--ack); }
.note-menu .dot.st-review { background: var(--pending); }
.note-menu .dot.st-done { background: var(--resolved); }

.popover .team-shot { display: flex; align-items: center; gap: 7px; margin: 6px 2px 0; color: var(--muted); font-size: 12px; cursor: pointer; }
.popover .team-shot input { margin: 0; accent-color: var(--accent); }

`
);
var PAGE_CURSOR_CSS = "*, *::before, *::after { cursor: crosshair !important; }";

// packages/toolbar/src/toolbar.ts
var MARKER_ATTRIBUTE = "data-agentic-ui-toolbar";
var MARKER_VERSION = "0.1";
var STAGE_ORDER = { todo: 0, progress: 1, review: 2, done: 3 };
function byStage(list2) {
  return list2.map((x, i) => ({ x, i })).sort((a, b) => (STAGE_ORDER[a.x.stage] ?? 4) - (STAGE_ORDER[b.x.stage] ?? 4) || a.i - b.i).map(({ x }) => x);
}
function pagePath(a) {
  try {
    return new URL(a.page.url).pathname + (a.page.hashRoute ?? "");
  } catch {
    return a.page.url;
  }
}
function onThisPage(a, linked = /* @__PURE__ */ new Set()) {
  return onPage(a, location.href, { anyOrigin: linked.has(noteOrigin(a)) });
}
function hostOf(a) {
  try {
    return new URL(a.page.url).host;
  } catch {
    return "another site";
  }
}
function sessionLine(x) {
  const since = new Date(x.startedAt);
  const at = Number.isNaN(since.getTime()) ? "" : `since ${String(since.getHours()).padStart(2, "0")}:${String(since.getMinutes()).padStart(2, "0")}`;
  return [x.client, at].filter(Boolean).join(" \xB7 ");
}
var WANTED_NOTE = "agentic-ui:open-note";
function noteOrigin(a) {
  try {
    return new URL(a.page.url).origin;
  } catch {
    return "";
  }
}
var DRAG_THRESHOLD = 6;
function setIfChanged(el, key, value) {
  const rec = el;
  if (rec[key] !== value) rec[key] = value;
}
var STATUS_LABEL = {
  draft: "Draft",
  pending: "Sent, waiting",
  acknowledged: "The agent is working",
  resolved: "Resolved",
  dismissed: "Dismissed"
};
function shortAgent(name) {
  return !name || name === "Coding agent" ? "agent" : name === "Claude Code" ? "Claude" : name;
}
function agentWho(handlers, a) {
  const hd = handlers.find((x) => {
    var _a;
    return x.twoWay && ((_a = a.sentTo) == null ? void 0 : _a.includes(x.name));
  });
  const name = hd == null ? void 0 : hd.label.replace(/^Send to /, "").trim();
  if (!name) return "The agent";
  return name === "Claude Code" ? "Claude" : name === "Coding agent" ? "The agent" : name;
}
var NO_AGENT = "To send it to your coding agent, turn on the coding agent in this site's settings.";
var workingLabel = (who) => `${who} is working`;
var statusLabel = (a, who = "The agent") => a.ask ? a.ask.kind === "permission" ? "Needs your OK" : "Needs your answer" : a.status === "draft" && filedUnlinked(a).length ? "Posted" : a.status === "acknowledged" ? workingLabel(who) : STATUS_LABEL[a.status];
var initials = (name) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join("");
var teamState = (t) => {
  var _a;
  return t.done ? "done" : ((_a = t.yours) == null ? void 0 : _a.assignee) ? "mine" : t.assignee ? "taken" : t.assignee === null ? "free" : "";
};
var TEAM_BUSY = {
  pick: "Picking\u2026",
  release: "Releasing\u2026",
  start: "Starting\u2026",
  review: "Moving to review\u2026",
  resolve: "Resolving\u2026",
  reopen: "Sending back\u2026"
};
var pinState = (a) => `s-${a.status}${a.ask ? " asking" : a.status === "acknowledged" ? " working" : ""}`;
var THEMES2 = [["dark", "Dark"], ["light", "Light"], ["system", "System"]];
var POSITIONS2 = [
  ["bottom-right", "Bottom right"],
  ["bottom-left", "Bottom left"],
  ["top-right", "Top right"],
  ["top-left", "Top left"]
];
function primaryInfo(t) {
  return t.kind === "text" ? t.element : t.elements[0];
}
function maskSelector(list2) {
  return (list2 ?? []).filter((sel) => {
    try {
      document.createDocumentFragment().querySelector(sel);
      return true;
    } catch {
      return false;
    }
  }).join(", ");
}
function withParams(url, search, keep) {
  const from = new URLSearchParams(search);
  const out = new URLSearchParams();
  for (const [k, v] of from) if (keep.includes(k)) out.append(k, v);
  const q = out.toString();
  return q ? `${url}?${q}` : url;
}
function withoutSource(t) {
  const strip = (e) => {
    if (!e.component) return e;
    const { source: _s, callSite: _c, ...component } = e.component;
    return { ...e, component };
  };
  return t.kind === "text" ? { ...t, element: strip(t.element) } : { ...t, elements: t.elements.map(strip) };
}
var KIND_ICON = { element: "code", text: "text", area: "area" };
function handlerIcon(hd) {
  if (/copy|clipboard/i.test(hd.name)) return "copy";
  if (/export|download/i.test(hd.name)) return "download";
  if (/mcp|claude|agent/i.test(hd.name)) return "agent";
  if (/jira|linear|github|gitlab|azure|devops|issue/i.test(hd.name)) return "tracker";
  return "send";
}
function shotPreview(shot, n) {
  const view = h("button", {
    class: "shot-view",
    type: "button",
    "aria-label": n ? `Screenshot ${n} of this note. Open full size` : "Screenshot attached to this note. Open full size",
    title: "Open full size",
    onclick: () => {
      const w = window.open();
      if (w) {
        w.document.title = "Screenshot";
        const img2 = w.document.createElement("img");
        img2.src = shot.dataUrl;
        img2.style.maxWidth = "100%";
        w.document.body.append(img2);
      }
    }
  });
  const img = new Image();
  img.onload = () => {
    const W = view.clientWidth || 300, H = view.clientHeight || 150;
    const r = shot.rect;
    const winW = Math.min(img.width, Math.max(r.width * 2.2, img.width * 0.45));
    const scale = Math.min(W / winW, 1.5);
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2 + Math.min(r.height, H / scale / 4);
    const sw = img.width * scale, sh = img.height * scale;
    const x = Math.min(0, Math.max(W - sw, W / 2 - cx * scale));
    const y = Math.min(0, Math.max(H - sh, H / 2 - cy * scale));
    view.style.backgroundImage = `url("${shot.dataUrl}")`;
    view.style.backgroundSize = `${sw}px ${sh}px`;
    view.style.backgroundPosition = `${x}px ${y}px`;
  };
  requestAnimationFrame(() => {
    img.src = shot.dataUrl;
  });
  return view;
}
function unfileWords(parts) {
  var _a;
  const verb = (p) => p.closes ? "close" : "delete";
  const records = parts.flatMap((p) => p.records);
  const closes = parts.some((p) => p.closes);
  const deletes = parts.some((p) => !p.closes);
  const noun = ((_a = parts[0]) == null ? void 0 : _a.noun) ?? "issue";
  const many = records.length > 1;
  return {
    question: `Also ${parts.map((p) => `${verb(p)} ${p.records.join(", ")} in ${p.where}`).join(" and ")}?`,
    detail: closes && deletes ? " It's changed for everyone on the team; deleting can't be undone." : closes ? " It's closed as not planned for everyone on the team, and can be reopened." : " It's deleted for everyone on the team and can't be undone.",
    both: !many ? `Delete note and ${parts[0].closes ? "close " : ""}${records[0]}` : closes && !deletes ? `Delete note and close ${noun}s` : closes ? "Delete note and its records" : `Delete note and ${noun}s`,
    keep: `Keep ${noun}${many ? "s" : ""}`
  };
}
function linkLabel(url) {
  try {
    const u = new URL(url);
    const workItem = /\/_workitems\/edit\/(\d+)\/?$/.exec(u.pathname);
    if (workItem) return `#${workItem[1]}`;
    if (u.hostname === "slack.com" || u.hostname.endsWith(".slack.com")) return "Slack";
    const issue = /^\/[^/]+\/[^/]+\/issues\/(\d+)\/?$/.exec(u.pathname);
    if (u.hostname === "github.com" && issue) return `#${issue[1]}`;
    const gitlab = /\/-\/issues\/(\d+)\/?$/.exec(u.pathname);
    if (gitlab) return `#${gitlab[1]}`;
    const lin = /^\/[^/]+\/issue\/([A-Z][A-Z0-9_]*-\d+)(\/|$)/.exec(u.pathname);
    if (u.hostname === "linear.app" && lin) return lin[1];
    const last = u.pathname.split("/").filter(Boolean).pop();
    return last ? decodeURIComponent(last) : u.host;
  } catch {
    return "link";
  }
}
function isMacLike() {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}
function describeTarget(t) {
  const name = (e) => {
    var _a;
    return ((_a = e.component) == null ? void 0 : _a.name) ?? `<${e.tag}>`;
  };
  switch (t.kind) {
    case "element": {
      const [first] = t.elements;
      if (t.elements.length === 1 && first) {
        return { title: name(first), sub: first.anchors.text ? `\u201C${first.anchors.text}\u201D` : first.selector };
      }
      return { title: `${t.elements.length} elements`, sub: t.elements.map(name).join(", ") };
    }
    case "text":
      return { title: `Text in ${name(t.element)}`, sub: `\u201C${t.text}\u201D` };
    case "area": {
      const n = t.elements.length + (t.omitted ?? 0);
      return { title: `Area \xB7 ${n} element${n === 1 ? "" : "s"}`, sub: `${Math.round(t.rect.width)}\xD7${Math.round(t.rect.height)}` };
    }
  }
}
var Toolbar = class {
  registry;
  handlers;
  store;
  storage;
  settingsKey;
  settings;
  capture;
  options;
  saving = false;
  /** A teammate's note to open once it's loaded (openTeamNote). */
  wantedTeam = null;
  wantedSend = false;
  /** A pick or release on its way to the tracker, by the team note's key. */
  teamBusy = null;
  teamBusyAct = null;
  /** The team note whose card asks the reporter why it isn't fixed, by key, and what they typed. */
  /** Not fixed, being written: the reason, whether a screenshot of the page goes with it, and while it's taken. */
  teamReopen = null;
  fieldOptions = /* @__PURE__ */ new Map();
  fieldState = /* @__PURE__ */ new Map();
  fieldVisible = /* @__PURE__ */ new Map();
  /** The team's rules and the model, from the host; null when the site has no ticket fields. */
  improveSettings = null;
  /** The download being built, by id. */
  downloading = null;
  /** Listens for the tester coming back after connecting a model (see `watchConnect`). */
  connectWatch = null;
  /** Each pinned element's clipping ancestors, for `inView`. */
  clippers = /* @__PURE__ */ new WeakMap();
  host;
  ui;
  root;
  /** Kept because a closed shadow root is unreachable from `host.shadowRoot`. */
  shadow;
  cursorStyle = null;
  mode = false;
  hovered = null;
  hoverToken = 0;
  selection = [];
  down = null;
  dragging = false;
  altSelecting = false;
  pending = null;
  /** Questions and permission requests already put in front of the user, so each pops up once. */
  shownAsks = /* @__PURE__ */ new Set();
  panel = "none";
  /** The Claude panel's pairing form. */
  pairing = { busy: false, code: "" };
  claudePoll;
  /** The next flow records a replay too: the site's default until the tester picks. */
  flowReplay = null;
  recordingShortcut = false;
  anchors = /* @__PURE__ */ new Map();
  /** Each multi-element note's elements, found once and kept while they stay in the page. */
  targetEls = /* @__PURE__ */ new Map();
  available = /* @__PURE__ */ new Map();
  sending = /* @__PURE__ */ new Set();
  /** The latest send per handler; the next one starts after it. */
  sendQueue = /* @__PURE__ */ new Map();
  toastTimer;
  frame = 0;
  /** Pins kept between redraws, by note ID, so the one under the cursor stays hovered and clickable. */
  pinEls = /* @__PURE__ */ new Map();
  /** The pin under the cursor, whose element is outlined. */
  focusPin = null;
  /** The note whose pin (or issue key) is under the cursor: it holds still until the cursor leaves or the page scrolls. */
  heldPin = null;
  /** A pin in the group of pins that's open (stacked out of its circle), or null. */
  openGroup = null;
  /** The circles standing for groups of pins on one spot, by their first pin. */
  clusterEls = /* @__PURE__ */ new Map();
  /** Text the user selected outside annotate mode, offered for a comment by the Comment button. */
  askRange = null;
  /** Where each text note's words are on the page, by note ID ('' for the note being written). */
  textRanges = /* @__PURE__ */ new Map();
  team = [];
  /** The recording in progress, or null. */
  flowRun = null;
  flowCounts = { error: 0, warning: 0, network: 0 };
  /** Counters that just went up, to pulse once. */
  flowBumped = /* @__PURE__ */ new Set();
  bumpTimer;
  /** The problems list: which kind it shows ('all' for every kind), and the problems once loaded. */
  problems = { kind: "all", list: null };
  flowBusy = false;
  flowTimer;
  flowClock = null;
  /** The form for a recorded flow, until it's sent or discarded. */
  flowForm = null;
  /** Problems ticked in the list, by seq, to make into notes. */
  picked = /* @__PURE__ */ new Set();
  cleanups = [];
  /** Origins whose notes in the store show here too (see InitOptions.linkedOrigins). */
  linked;
  /** Import is reading a file. */
  importing = false;
  constructor(options) {
    var _a, _b;
    this.options = options;
    this.registry = new AdapterRegistry(options.adapters ?? []);
    this.handlers = (options.handlers ?? []).filter((hd) => hd.schemaVersions.includes(1));
    const prefix = `agentic-ui:${options.project ?? location.origin}`;
    this.storage = options.storage ?? localStorageBackend;
    this.store = new AnnotationStore(`${prefix}:annotations`, this.storage);
    this.linked = new Set(options.linkedOrigins ?? []);
    this.linkImported();
    void this.store.ready.then(() => {
      if (this.linkImported()) this.render();
      this.openWantedNote();
    });
    this.settingsKey = options.settingsKey ?? `${prefix}:settings`;
    const settings = readSettings(this.settingsKey, options.defaults ?? {}, this.storage);
    if (settings instanceof Promise) {
      this.settings = this.withLocked({ ...DEFAULT_SETTINGS, ...options.defaults });
      void settings.then((s) => {
        this.settings = this.withLocked(s);
        this.render();
      });
    } else {
      this.settings = this.withLocked(settings);
    }
    const ignoreAttribute = options.ignoreAttribute ?? DEFAULT_IGNORE_ATTRIBUTE;
    const mask = maskSelector((_a = options.privacy) == null ? void 0 : _a.mask);
    this.host = document.createElement("agentic-ui-toolbar");
    this.host.setAttribute(ignoreAttribute, "");
    this.capture = { registry: this.registry, ignoreAttribute, exclude: (el) => el === this.host || !!mask && el.closest(mask) !== null };
    const shadow = this.host.attachShadow({ mode: options.shadowMode ?? "open" });
    this.shadow = shadow;
    this.ui = {
      highlight: h("div", { class: "highlight", hidden: true }),
      label: h("div", { class: "label", hidden: true }),
      area: h("div", { class: "area", hidden: true }),
      selected: h("div"),
      pins: h("div"),
      marks: h("div"),
      focus: h("div", { hidden: true }),
      ask: h("button", { class: "ask glass", type: "button", hidden: true, "data-action": "comment-selection", "aria-label": "Comment on the selected text" }, icon("notes", 14), "Comment"),
      popover: h("div", { class: "popover glass", hidden: true, role: "dialog" }),
      chip: h("div", { class: "chip glass", hidden: true }),
      toast: h("div", { class: "toast", hidden: true, role: "status" }),
      alert: h("div", { class: "edge-alert glass", hidden: true, role: "alert" }),
      dock: h("div", { class: "dock" }),
      panel: h("div", { class: "panel glass", hidden: true }),
      bar: h("div", { class: "bar glass", role: "toolbar", "aria-label": "Agentic UI annotations" })
    };
    this.ui.dock.append(this.ui.panel, this.ui.chip, this.ui.bar);
    const u = this.ui;
    this.root = h("div", { class: "root" }, u.marks, u.focus, u.selected, u.highlight, u.label, u.area, u.pins, u.ask, u.popover, u.alert, u.toast, u.dock);
    u.ask.addEventListener("pointerdown", (e) => e.preventDefault());
    u.ask.addEventListener("mousedown", (e) => e.preventDefault());
    u.ask.addEventListener("click", () => {
      const range = this.askRange;
      this.hideAsk();
      if (range) void this.annotateRange(range);
    });
    shadow.append(h("style", {}, CSS), this.root);
    document.documentElement.append(this.host);
    if (options.marker !== false) document.documentElement.setAttribute(MARKER_ATTRIBUTE, MARKER_VERSION);
    this.listen(window, "keydown", this.onKeyDown, true);
    this.listen(window, "pointerdown", this.onPointerDown, true);
    this.listen(window, "pointerdown", (e) => {
      if (this.openGroup && !this.inHost(e)) {
        this.openGroup = null;
        this.renderPins();
      }
    }, true);
    this.listen(window, "pointermove", this.onPointerMove, true);
    this.listen(window, "pointerup", this.onPointerUp, true);
    for (const type of ["mousedown", "mouseup", "click", "dblclick", "auxclick"]) this.listen(window, type, this.onBlock, true);
    this.listen(window, "scroll", () => {
      this.heldPin = null;
      this.schedule();
    }, { capture: true, passive: true });
    this.listen(window, "resize", this.schedule);
    this.listen(window, "mouseup", () => setTimeout(() => this.offerSelection(), 0));
    this.listen(window, "keyup", (e) => {
      if (e.shiftKey || e.key === "Shift") setTimeout(() => this.offerSelection(), 0);
    });
    this.listen(document, "selectionchange", () => {
      var _a2;
      if (this.askRange && (((_a2 = getSelection()) == null ? void 0 : _a2.isCollapsed) ?? true)) this.hideAsk();
    });
    this.listen(document, "visibilitychange", () => {
      if (document.visibilityState === "visible") {
        this.refreshAvailability();
        this.renderAskAlert();
      }
    });
    let mutationTimer;
    const observer = new MutationObserver(() => {
      clearTimeout(mutationTimer);
      mutationTimer = setTimeout(() => this.schedule(), 100);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    const interval = setInterval(() => this.store.all().length > 0 && this.schedule(), 500);
    const availability = setInterval(() => this.refreshAvailability(), 1e4);
    this.cleanups.push(() => {
      observer.disconnect();
      clearTimeout(mutationTimer);
      clearInterval(interval);
      clearInterval(availability);
    });
    this.cleanups.push(this.store.subscribe(() => {
      this.linkImported();
      this.render();
    }), () => this.store.dispose(), () => {
      clearInterval(this.flowTimer);
      clearTimeout(this.bumpTimer);
    });
    if (options.problems) {
      this.cleanups.push(options.problems.subscribe(() => this.problemsChanged()));
      this.flowCounts = problemCounts(options.problems.list());
    }
    if ((_b = options.flow) == null ? void 0 : _b.running) this.setFlow(options.flow.running);
    const link = options.agentLink;
    if (link) {
      this.cleanups.push(link.subscribe(() => this.render()), () => clearInterval(this.claudePoll));
      void link.refresh();
      if (options.initialPanel === "claude") this.openClaude();
    }
    void this.store.ready.then(() => this.connectHandlers());
    this.refreshAvailability();
    this.render();
  }
  get annotations() {
    return this.store.all();
  }
  get maxShots() {
    return Math.max(1, Math.min(MAX_SCREENSHOTS, this.options.maxScreenshots ?? MAX_SCREENSHOTS));
  }
  /** Settings the team fixed in its config, whatever was saved. */
  withLocked(s) {
    var _a;
    const out = { ...s };
    for (const k of this.options.locked ?? []) {
      const v = (_a = this.options.defaults) == null ? void 0 : _a[k];
      out[k] = v !== void 0 ? v : DEFAULT_SETTINGS[k];
    }
    return out;
  }
  canNote(kind) {
    var _a;
    return ((_a = this.options.capture) == null ? void 0 : _a[kind]) !== false;
  }
  isAnnotating() {
    return this.mode;
  }
  setAnnotating(on) {
    var _a;
    if (on === this.mode) return;
    this.mode = on;
    if (on) {
      this.hideAsk();
      void this.registry.prepare();
      this.cursorStyle = document.createElement("style");
      this.cursorStyle.textContent = PAGE_CURSOR_CSS;
      document.head.append(this.cursorStyle);
    } else {
      (_a = this.cursorStyle) == null ? void 0 : _a.remove();
      this.cursorStyle = null;
      this.hover(null);
      this.selection = [];
      this.down = null;
      this.dragging = false;
      this.ui.area.hidden = true;
    }
    this.render();
  }
  destroy() {
    this.setAnnotating(false);
    for (const fn of this.cleanups.splice(0)) fn();
    cancelAnimationFrame(this.frame);
    clearTimeout(this.toastTimer);
    this.host.remove();
    if (this.options.marker !== false) document.documentElement.removeAttribute(MARKER_ATTRIBUTE);
  }
  notify(message, error = false) {
    this.toast(message, error);
  }
  setFlow(run) {
    this.flowRun = run;
    this.flowCounts = this.problemsNow() ? problemCounts(this.problemsNow()) : (run == null ? void 0 : run.counts) ?? { error: 0, warning: 0, network: 0 };
    this.flowBumped.clear();
    clearInterval(this.flowTimer);
    if (run) this.flowTimer = setInterval(() => this.tickFlow(), 1e3);
    if (!run && this.panel === "problems" && !this.options.problems) this.panel = "none";
    this.render();
  }
  addNotes(notes) {
    for (const a of notes) this.store.add(a);
  }
  /** The page's problems the counters and list are about: since the recording started, or all. */
  problemsNow() {
    const host = this.options.problems;
    if (!host) return null;
    const all = host.list();
    const run = this.flowRun;
    return run ? all.filter((p) => p.at >= run.startedAt) : all;
  }
  problemsChanged() {
    const now = this.problemsNow();
    if (!now) return;
    this.bumpCounts(problemCounts(now));
    if (this.panel === "problems") this.render();
  }
  setFlowCounts(counts) {
    if (!this.flowRun) return;
    this.bumpCounts(counts);
  }
  bumpCounts(counts) {
    const before = this.flowCounts;
    const up = Object.keys(counts).filter((k) => counts[k] > before[k]);
    if (up.length === 0) return;
    this.flowCounts = { ...counts };
    this.flowBumped = new Set(up);
    clearTimeout(this.bumpTimer);
    this.bumpTimer = setTimeout(() => this.flowBumped.clear(), 700);
    if (this.panel === "problems") void this.loadProblems();
    this.render();
  }
  openProblems(kind) {
    if (this.panel === "problems" && this.problems.kind === kind) {
      this.panel = "none";
      this.render();
      return;
    }
    this.panel = "problems";
    this.problems = { kind, list: this.problems.list };
    if (this.options.problems) {
      this.render();
      return;
    }
    this.render();
    void this.loadProblems();
  }
  async loadProblems() {
    var _a, _b;
    const list2 = await ((_b = (_a = this.options.flow) == null ? void 0 : _a.events) == null ? void 0 : _b.call(_a).catch(() => null));
    if (list2) this.problems.list = list2;
    if (this.panel === "problems") this.render();
  }
  renderProblems(panel) {
    if (this.options.problems) {
      this.renderPageProblems(panel);
      return;
    }
    const { kind, list: list2 } = this.problems;
    panel.append(this.panelHead("Problems while recording"));
    const tabs = h("div", { class: "problem-tabs", role: "tablist" });
    for (const k of ["all", "error", "warning", "network"]) {
      const n = k === "all" ? this.flowCounts.error + this.flowCounts.warning + this.flowCounts.network : this.flowCounts[k];
      tabs.append(h("button", {
        class: `btn sm${kind === k ? " on" : ""}`,
        role: "tab",
        "aria-selected": String(kind === k),
        onclick: () => {
          this.problems.kind = k;
          this.render();
        }
      }, k === "all" ? "All" : PROBLEM_LABEL[k].title, h("span", { class: "count" }, n)));
    }
    panel.append(tabs);
    const shown = (list2 ?? []).filter((e) => kind === "all" || e.kind === kind);
    if (!list2) {
      panel.append(h("div", { class: "empty" }, h("span", { class: "spinner" })));
      return;
    }
    if (shown.length === 0) {
      panel.append(h("div", { class: "empty" }, h("strong", {}, "Nothing so far")));
      return;
    }
    const rows = h("div", { class: "list problem-list" });
    for (const e of shown.slice().reverse()) {
      rows.append(h(
        "div",
        { class: `problem-row k-${e.kind}` },
        h("span", { class: "at" }, formatClock(e.t)),
        icon(PROBLEM_LABEL[e.kind].icon, 13),
        h(
          "div",
          { class: "what" },
          h("div", { class: "msg", title: e.message }, e.message),
          e.source || e.page ? h("div", { class: "src" }, [e.source, e.page].filter(Boolean).join(" \xB7 ")) : null
        ),
        e.count > 1 ? h("span", { class: "times" }, `\xD7${e.count}`) : null
      ));
    }
    panel.append(rows);
  }
  /** The page's problems with a tick each: the ticked ones become notes. */
  renderPageProblems(panel) {
    const { kind } = this.problems;
    const run = this.flowRun;
    const all = this.problemsNow() ?? [];
    const counts = problemCounts(all);
    panel.append(this.panelHead(run ? "Problems while recording" : "Problems on this site"));
    const tabs = h("div", { class: "problem-tabs", role: "tablist" });
    for (const k of ["all", "error", "warning", "network"]) {
      const n2 = k === "all" ? counts.error + counts.warning + counts.network : counts[k];
      tabs.append(h("button", {
        class: `btn sm${kind === k ? " on" : ""}`,
        role: "tab",
        "aria-selected": String(kind === k),
        onclick: () => {
          this.problems.kind = k;
          this.render();
        }
      }, k === "all" ? "All" : PROBLEM_LABEL[k].title, h("span", { class: "count" }, n2)));
    }
    panel.append(tabs);
    const shown = all.filter((e) => kind === "all" || e.kind === kind);
    const noted = this.notedProblems();
    for (const seq of [...this.picked]) if (!all.some((p) => p.seq === seq) || noted.has(problemKey(all.find((p) => p.seq === seq)))) this.picked.delete(seq);
    if (shown.length === 0) {
      panel.append(h("div", { class: "empty" }, h("strong", {}, "Nothing so far"), h("span", {}, "Errors, warnings and failed requests show up here as they happen.")));
      return;
    }
    const rows = h("div", { class: "list problem-list" });
    for (const e of shown.slice().reverse()) {
      const done2 = noted.has(problemKey(e));
      const box = h("input", {
        type: "checkbox",
        "data-problem": String(e.seq),
        checked: this.picked.has(e.seq),
        disabled: done2,
        "aria-label": done2 ? "Already a note" : "Make a note of this",
        onchange: (ev) => {
          if (ev.target.checked) this.picked.add(e.seq);
          else this.picked.delete(e.seq);
          this.render();
        }
      });
      rows.append(h(
        "label",
        { class: `problem-row pick k-${e.kind}${done2 ? " noted" : ""}` },
        box,
        h("span", { class: "at" }, run ? formatClock(Math.max(0, e.at - run.startedAt)) : timeOfDay(e.at)),
        icon(PROBLEM_LABEL[e.kind].icon, 13),
        h(
          "div",
          { class: "what" },
          h("div", { class: "msg", title: e.message }, e.message),
          e.source || e.page ? h("div", { class: "src" }, [e.source, e.page].filter(Boolean).join(" \xB7 ")) : null
        ),
        done2 ? h("span", { class: "times" }, "Noted") : e.count > 1 ? h("span", { class: "times" }, `\xD7${e.count}`) : null
      ));
    }
    panel.append(rows);
    const open = shown.filter((e) => !noted.has(problemKey(e)));
    const n = this.picked.size;
    panel.append(h(
      "div",
      { class: "panel-foot" },
      open.length ? h("button", {
        class: "btn sm ghost",
        "data-action": "pick-problems",
        onclick: () => {
          const every = open.every((e) => this.picked.has(e.seq));
          for (const e of open) {
            if (every) this.picked.delete(e.seq);
            else this.picked.add(e.seq);
          }
          this.render();
        }
      }, open.every((e) => this.picked.has(e.seq)) ? "Clear" : "Select all") : h("span"),
      h("button", {
        class: "btn sm primary",
        "data-action": "note-problems",
        disabled: n === 0,
        onclick: () => void this.noteProblems()
      }, icon("notes", 14), n > 1 ? `Make ${n} notes` : "Make a note")
    ));
  }
  /** Problems already made into notes, by their key. */
  notedProblems() {
    var _a;
    const out = /* @__PURE__ */ new Set();
    for (const a of this.store.all()) {
      const p = (_a = a.extensions) == null ? void 0 : _a.problem;
      if (p && typeof p.seq === "number" && typeof p.message === "string") out.add(problemKey(p));
    }
    return out;
  }
  /** One note per ticked problem, oldest first. A note made while recording is the flow's next step. */
  async noteProblems() {
    var _a;
    const host = this.options.problems;
    if (!host) return;
    const list2 = host.list().filter((p) => this.picked.has(p.seq));
    this.picked.clear();
    const run = this.flowRun;
    let step = run ? Math.max(0, ...this.store.all().filter((x) => {
      var _a2;
      return ((_a2 = x.flow) == null ? void 0 : _a2.id) === run.id;
    }).map((x) => x.flow.step)) : 0;
    let made = 0;
    for (const p of list2) {
      const page = pageInfo(window, this.registry);
      const keep = (_a = this.options.privacy) == null ? void 0 : _a.keepUrlParams;
      if (keep == null ? void 0 : keep.length) page.url = withParams(page.url, location.search, keep);
      if (p.page && p.page !== location.pathname) {
        try {
          page.url = new URL(p.page, location.origin).href;
          page.title = "";
        } catch {
        }
      }
      let a = createAnnotation({
        comment: problemComment(p),
        page,
        target: { kind: "area", rect: { x: 0, y: 0, width: innerWidth, height: innerHeight }, elements: [] },
        extensions: { problem: { ...p } }
      });
      if (run && p.at >= run.startedAt) a = { ...a, flow: { id: run.id, step: ++step, t: p.at - run.startedAt } };
      if (host.prepare) a = await host.prepare(a).catch(() => a);
      this.store.add(a);
      made++;
    }
    this.render();
    if (made) this.toast(made === 1 ? "Made a note of it. It's in Notes." : `Made ${made} notes. They're in Notes.`);
  }
  flowStopped(rec, message, opts) {
    this.setFlow(null);
    this.flowForm = { rec, title: "", description: "", busy: null, canSend: [], filed: [], ...message ? { info: message } : {}, ...(opts == null ? void 0 : opts.waiting) ? { waiting: opts.waiting } : {} };
    this.panel = "none";
    this.render();
    this.focusFlowTitle();
    this.flowSends().forEach((send, i) => {
      void send.available().catch(() => false).then((ok) => {
        var _a;
        if (((_a = this.flowForm) == null ? void 0 : _a.rec) === rec) {
          this.flowForm.canSend[i] = ok;
          this.render();
        }
      });
    });
  }
  flowSends() {
    var _a;
    const s = (_a = this.options.flow) == null ? void 0 : _a.send;
    return s ? Array.isArray(s) ? s : [s] : [];
  }
  focusFlowTitle() {
    requestAnimationFrame(() => {
      var _a;
      return (_a = this.ui.panel.querySelector('[data-field="flow-title"]')) == null ? void 0 : _a.focus();
    });
  }
  /** Sends to one destination; by default the first that's set up and not sent to yet. */
  async sendFlow(index) {
    const f = this.flowForm;
    const sends = this.flowSends();
    const i = index ?? sends.findIndex((_, j) => (f == null ? void 0 : f.canSend[j]) !== false && !(f == null ? void 0 : f.filed[j]));
    const send = sends[i];
    if (!f || !send || f.busy !== null || f.filed[i]) return;
    f.busy = i;
    f.error = void 0;
    this.render();
    try {
      f.filed[i] = await send.run(f.rec, { title: f.title.trim(), description: f.description.trim() });
    } catch (err) {
      f.error = err instanceof Error ? err.message : String(err);
    }
    f.busy = null;
    this.render();
  }
  async discardFlow() {
    var _a, _b, _c;
    const f = this.flowForm;
    if (!f || f.busy !== null) return;
    f.busy = -1;
    this.render();
    await ((_b = (_a = this.options.flow) == null ? void 0 : _a.discard) == null ? void 0 : _b.call(_a, f.rec).catch(() => {
    }));
    for (const a of this.store.all()) {
      if (((_c = a.flow) == null ? void 0 : _c.id) !== f.rec.id) continue;
      this.store.update(a.id, { flow: void 0 });
    }
    this.flowForm = null;
    this.render();
    this.toast("Recording discarded.");
  }
  /** Discard all: every recording of the site that wasn't sent, not just the one shown. */
  async discardAllFlows() {
    const f = this.flowForm;
    const host = this.options.flow;
    if (!f || f.busy !== null || !(host == null ? void 0 : host.discardAll)) return;
    f.busy = -1;
    this.render();
    const n = await host.discardAll().catch(() => null);
    for (const a of this.store.all()) if (a.flow) this.store.update(a.id, { flow: void 0 });
    this.flowForm = null;
    this.render();
    this.toast(n === null ? "Couldn't discard the recordings. Try again." : `Discarded ${n} recording${n === 1 ? "" : "s"}.`, n === null);
  }
  closeFlowForm() {
    this.flowForm = null;
    this.render();
  }
  renderFlowForm(panel) {
    const f = this.flowForm;
    const host = this.options.flow;
    const sends = this.flowSends();
    const busy = f.busy !== null;
    const sent = f.filed.some(Boolean);
    const length = f.rec.durationMs !== void 0 ? `${formatClock(f.rec.durationMs)}${f.rec.bytes ? " \xB7 " : ""}` : "";
    const steps = this.store.all().filter((a) => {
      var _a;
      return ((_a = a.flow) == null ? void 0 : _a.id) === f.rec.id;
    }).length;
    const dest = (send) => send.label.replace(/^Send to /, "");
    const sendButton = (send, i, primary, label = send.label) => h("button", {
      class: `btn sm${primary ? " primary" : ""}`,
      "data-action": "send-flow",
      "data-to": dest(send),
      disabled: busy || f.canSend[i] === false,
      onclick: () => void this.sendFlow(i)
    }, f.busy === i ? h("span", { class: "spinner" }) : icon(/claude|agent/i.test(send.label) ? "agent" : "tracker", 14), f.busy === i ? "Sending\u2026" : label);
    panel.classList.add("flow-form");
    panel.append(h(
      "div",
      { class: "panel-head" },
      h("h2", {}, icon("record", 15), sent ? sends.every((x) => /^Save/.test(x.label)) ? "Flow saved" : "Flow sent" : f.rec.kept ? "Replay made" : "Flow recorded", h("span", { class: "sub" }, `${length}${f.rec.bytes ? formatBytes(f.rec.bytes) : ""}`)),
      sent ? h("button", { class: "btn icon sm ghost", "aria-label": "Close", onclick: () => this.closeFlowForm() }, icon("x", 14)) : null
    ));
    if (sent) {
      const done2 = f.filed.filter((r) => !!r);
      const others = sends.map((send, i) => ({ send, i })).filter(({ i }) => !f.filed[i] && f.canSend[i] !== false);
      panel.append(h(
        "div",
        { class: "flow-body" },
        ...done2.map((r) => h("p", { class: "flow-done", role: "status" }, icon("check", 15), r.message)),
        f.error ? h("p", { class: "flow-error", role: "alert" }, f.error) : null,
        h(
          "div",
          { class: "flow-actions" },
          ...done2.filter((r) => r.link).map((r) => h("a", { class: "btn sm primary", href: r.link, target: "_blank", rel: "noopener noreferrer", "data-action": "open-flow-issue" }, r.key ? `Open ${r.key}` : "Open")),
          done2.every((r) => r.recordingKept) && host.watch ? h("button", { class: "btn sm", "data-action": "watch-flow", onclick: () => host.watch(f.rec) }, f.rec.kept || host.video === false ? "Download the replay" : "Download the video") : null,
          ...others.map(({ send, i }) => sendButton(send, i, false, send.label.replace(/^Send/, "Also send")))
        )
      ));
      return;
    }
    const title = h("input", {
      type: "text",
      "data-field": "flow-title",
      placeholder: "What went wrong, in a few words",
      maxlength: "255",
      value: f.title,
      disabled: busy,
      oninput: (e) => {
        f.title = e.target.value;
      },
      onkeydown: (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          void this.sendFlow();
        }
      }
    });
    const description = h("textarea", {
      "data-field": "flow-description",
      placeholder: "Steps, what you expected, what happened instead (optional)",
      disabled: busy,
      oninput: (e) => {
        f.description = e.target.value;
      }
    });
    description.value = f.description;
    const c = f.rec.counts;
    const problems = c ? ["error", "warning", "network"].filter((k) => c[k] > 0).map((k) => `${c[k]} ${c[k] === 1 ? PROBLEM_LABEL[k].one : PROBLEM_LABEL[k].many}`) : [];
    panel.append(h(
      "div",
      { class: "flow-body" },
      f.info ? h("p", { class: "note" }, f.info) : null,
      f.waiting ? h("p", { class: "note", "data-flow": "waiting" }, `${f.waiting} more from earlier ${f.waiting === 1 ? "is" : "are"} waiting too. Discard all removes every recording from this site that wasn't sent.`) : null,
      steps ? h("p", { class: "flow-steps" }, icon("notes", 14), `${steps} numbered step${steps === 1 ? "" : "s"}, with their screenshots.`) : null,
      problems.length ? h("p", { class: "flow-problems" }, icon("alert", 14), `While recording: ${problems.join(", ")}. They're sent with it.`) : null,
      h("label", {}, h("span", {}, "Title"), title),
      h("label", {}, h("span", {}, "Description"), description),
      ...f.canSend.length === sends.length && sends.every((_, i) => f.canSend[i] === false) ? sends.map((send) => h("p", { class: "flow-warn" }, `${dest(send)} isn't set up for this site.`, send.setup ? h("button", { class: "link", type: "button", onclick: () => send.setup() }, "Set it up") : null)) : [],
      f.error ? h("p", { class: "flow-error", role: "alert" }, f.error) : null
    ));
    const main = Math.max(0, sends.findIndex((_, i) => f.canSend[i] !== false));
    panel.append(h(
      "div",
      { class: "panel-foot" },
      h(
        "div",
        { class: "flow-side" },
        // Nothing to watch when the recording came out empty (or had no video).
        host.watch && (f.rec.bytes > 0 || f.rec.kept) ? h("button", { class: "btn sm ghost", "data-action": "watch-flow", disabled: busy, onclick: () => host.watch(f.rec) }, "Watch") : null,
        host.discard ? h("button", { class: "btn sm ghost danger", "data-action": "discard-flow", disabled: busy, onclick: () => void this.discardFlow() }, "Discard") : null,
        f.waiting && host.discardAll ? h("button", { class: "btn sm ghost danger", "data-action": "discard-all-flows", disabled: busy, onclick: () => void this.discardAllFlows() }, `Discard all (${f.waiting + 1})`) : null
      ),
      sends.length ? h("div", { class: "flow-sends" }, ...sends.map((send, i) => ({ send, i })).filter(({ i }) => i !== main && f.canSend[i] !== false).map(({ send, i }) => sendButton(send, i, false)), sendButton(sends[main], main, true)) : h("button", { class: "btn sm primary", onclick: () => this.closeFlowForm() }, "Done")
    ));
  }
  async toggleFlow() {
    const host = this.options.flow;
    if (!host || this.flowBusy) return;
    this.flowBusy = true;
    this.render();
    try {
      if (!this.flowRun) {
        if (this.panel === "flow-mode") this.panel = "none";
        const run = await host.start(this.replayWanted() ? { replay: true } : void 0);
        this.flowBusy = false;
        this.setFlow(run);
      } else {
        const rec = await host.stop();
        this.flowBusy = false;
        this.flowStopped(rec);
      }
    } catch (err) {
      this.flowBusy = false;
      this.render();
      this.toast(err instanceof Error ? err.message : String(err), true);
    }
  }
  replayWanted() {
    var _a;
    const offer = (_a = this.options.flow) == null ? void 0 : _a.replay;
    return !!offer && (this.flowReplay ?? offer.on);
  }
  /** What Flow records: a video, or a video and the page's DOM. */
  renderFlowMode(panel) {
    panel.append(this.panelHead("Record a flow"));
    const replay = this.replayWanted();
    const choice = (on, title, sub) => h("button", {
      class: `flow-mode${replay === on ? " on" : ""}`,
      role: "menuitemradio",
      "aria-checked": String(replay === on),
      "data-flow-mode": on ? "replay" : "video",
      onclick: () => {
        this.flowReplay = on;
        this.panel = "none";
        this.render();
      }
    }, h("span", { class: "radio", "aria-hidden": "true" }), h("span", {}, h("span", { class: "title" }, title), h("span", { class: "sub" }, sub)));
    panel.append(h(
      "div",
      { class: "flow-modes", role: "menu", "aria-label": "What Flow records" },
      choice(false, "Video", "A video of this tab. Plays inline in Jira and Slack."),
      choice(true, "Video + replay", "Also records the page itself: a replay anyone can open in a browser, and a record of what was clicked and what changed that coding agents can read. Typed values are masked.")
    ));
  }
  /** Updates the recording time in place: redrawing the bar every second would steal hover and focus. */
  tickFlow() {
    if (this.flowRun && this.flowClock) this.flowClock.textContent = formatClock(Date.now() - this.flowRun.startedAt);
  }
  openNote(id) {
    let tries = 0;
    const attempt = () => {
      const a = this.store.get(id);
      const el = a ? this.anchorFor(a) : null;
      if ((!a || !el) && tries++ < 15) {
        setTimeout(attempt, 200);
        return;
      }
      if (!a) {
        this.toast("That note isn't on this site any more.", true);
        return;
      }
      if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
      else this.scrollToWhere(a);
      this.openPopover({ target: a.target, anchor: el, editing: a.id });
    };
    attempt();
  }
  /**
   * Opens a note's page: the same path here, for a note from a linked or imported site. The note
   * opens once that page has loaded (wantedNote), or right away when only the hash route changed.
   */
  goToNote(a) {
    let url;
    try {
      url = new URL(a.page.url);
    } catch {
      this.toast("This note's page address can't be opened.", true);
      return;
    }
    if (url.origin !== location.origin && !this.linked.has(url.origin)) {
      this.toast(`This note is on ${url.host}.`, true);
      return;
    }
    const there = `${location.origin}${url.pathname}${url.search}${a.page.hashRoute ?? ""}`;
    try {
      sessionStorage.setItem(WANTED_NOTE, a.id);
    } catch {
    }
    location.assign(there);
    setTimeout(() => this.openWantedNote(), 300);
  }
  /** The note goToNote asked for, once its page is showing. */
  openWantedNote() {
    let id = null;
    try {
      id = sessionStorage.getItem(WANTED_NOTE);
    } catch {
      return;
    }
    const a = id ? this.store.get(id) : void 0;
    if (!id || !a || !this.here(a)) return;
    try {
      sessionStorage.removeItem(WANTED_NOTE);
    } catch {
    }
    this.openNote(id);
  }
  /** For a note whose element isn't on the page: where the tester had scrolled to when they wrote it. */
  scrollToWhere(a) {
    var _a, _b;
    const y = (_b = (_a = a.details) == null ? void 0 : _a.scroll) == null ? void 0 : _b.y;
    if (typeof y === "number") scrollTo({ top: y, behavior: "smooth" });
  }
  openTeamNote(key, opts) {
    this.wantedTeam = key;
    this.wantedSend = !!(opts == null ? void 0 : opts.send);
    this.showWantedTeam(false);
  }
  /** Opens the note asked for by openTeamNote, if it's here; after a load (`final`), gives up with a message. */
  showWantedTeam(final) {
    var _a, _b;
    const key = this.wantedTeam;
    if (!key) return;
    const own = this.store.all().find((a) => this.team.some((t2) => t2.key === key && t2.annotation.id === a.id) || Object.values(filedLinks(a)).some((l) => linkLabel(l) === key));
    if (own) {
      this.wantedTeam = null;
      const anchor2 = this.anchorFor(own);
      anchor2 == null ? void 0 : anchor2.scrollIntoView({ block: "center", inline: "nearest" });
      this.openPopover({ target: own.target, anchor: anchor2, editing: own.id });
      if (this.wantedSend) {
        this.wantedSend = false;
        const agent2 = this.siteAgent();
        if (!agent2) this.toast(NO_AGENT, true);
        else if (isUnsent(own, agent2)) void this.sendWith(agent2, [own.id]);
      }
      return;
    }
    const t = this.teamHere().find((x) => x.key === key) ?? this.team.find((x) => x.key === key && !this.store.get(x.annotation.id) && this.anchorFor(x.annotation));
    if (!t) {
      if (final) {
        this.wantedTeam = null;
        const listed = this.team.some((x) => x.key === key);
        this.toast(listed ? `${key} is for another page, and its element isn't on this one.` : `${key} isn't open for you any more: it may be done, or someone else picked it.`, true);
      }
      return;
    }
    this.wantedTeam = null;
    const send = this.wantedSend;
    this.wantedSend = false;
    const anchor = this.anchorFor(t.annotation);
    anchor == null ? void 0 : anchor.scrollIntoView({ block: "center", inline: "nearest" });
    const agent = send && ((_a = t.yours) == null ? void 0 : _a.assignee) && !t.done ? this.siteAgent() : void 0;
    if (agent) {
      void this.sendTeamNote(t, agent);
      return;
    }
    this.openPopover({ target: t.annotation.target, anchor, team: t });
    if (send) this.toast(((_b = t.yours) == null ? void 0 : _b.assignee) ? NO_AGENT : `Pick ${t.key} first, then send it to your agent.`, true);
  }
  /** The site's coding agent, when it's switched on. */
  siteAgent() {
    return this.enabledHandlers().find((hd) => hd.twoWay);
  }
  setTeamNotes(notes) {
    var _a;
    this.team = notes;
    this.showWantedTeam(true);
    const open = (_a = this.pending) == null ? void 0 : _a.team;
    if (open) {
      const fresh = notes.find((t) => t.annotation.id === open.annotation.id && t.key === open.key);
      if (fresh) this.pending.team = fresh;
      else this.closePopover();
    }
    this.render();
  }
  /** Teammates' notes for this page that aren't already the user's own. */
  teamHere() {
    return this.team.filter((t) => {
      if (this.store.get(t.annotation.id)) return false;
      return onPage(t.annotation, location.href, { anyOrigin: true });
    });
  }
  async send(handler, ids) {
    const hd = this.handlers.find((x) => x.name === handler);
    if (hd) await this.sendWith(hd, ids);
  }
  /** Hides the toolbar, pins and highlights for a screenshot. Resolves once the page has repainted. */
  async hideUi() {
    var _a;
    this.host.style.setProperty("visibility", "hidden", "important");
    (_a = this.cursorStyle) == null ? void 0 : _a.remove();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    return () => {
      this.host.style.removeProperty("visibility");
      if (this.cursorStyle) document.head.append(this.cursorStyle);
    };
  }
  // ---- Events ----
  listen(target, type, fn, opts) {
    const bound = fn.bind(this);
    target.addEventListener(type, bound, opts);
    this.cleanups.push(() => target.removeEventListener(type, bound, opts));
  }
  inHost(e) {
    return e.composedPath().includes(this.host);
  }
  nodeInHost(node) {
    for (let n = node; n; n = n.parentNode ?? (n instanceof ShadowRoot ? n.host : null)) if (n === this.host) return true;
    return false;
  }
  /** The element under the event, looking into the app's open shadow roots. */
  eventElement(e) {
    const t = e.composedPath()[0];
    if (t instanceof Element) return t;
    return t instanceof Node ? t.parentElement : null;
  }
  onKeyDown(e) {
    var _a, _b, _c;
    if (this.recordingShortcut) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        this.recordingShortcut = false;
        this.render();
        return;
      }
      const s = shortcutFromEvent(e);
      if (s) {
        this.settings = { ...this.settings, shortcut: s };
        saveSettings(this.settingsKey, this.settings, this.storage);
        this.recordingShortcut = false;
        this.render();
      }
      return;
    }
    const inside = this.inHost(e);
    const typing = inside && (e.composedPath()[0] instanceof HTMLTextAreaElement || this.shadow.activeElement instanceof HTMLTextAreaElement);
    if (typing) return;
    if (matchesShortcut(e, this.settings.shortcut)) {
      e.preventDefault();
      e.stopPropagation();
      const sel = window.getSelection();
      if (!this.mode && this.canNote("text") && sel && !sel.isCollapsed && !this.nodeInHost(sel.anchorNode)) void this.annotateSelection();
      else this.setAnnotating(!this.mode);
      return;
    }
    if (e.key === "Escape") {
      if ((_a = this.pending) == null ? void 0 : _a.menu) {
        if (!this.pending.menu.busy) {
          this.pending.menu = void 0;
          this.renderPopover();
          (_b = this.ui.popover.querySelector('[data-action="note-menu"]')) == null ? void 0 : _b.focus();
        }
      } else if (this.pending) this.closePopover();
      else if (!this.ui.ask.hidden) {
        this.hideAsk();
        (_c = getSelection()) == null ? void 0 : _c.removeAllRanges();
      } else if (this.selection.length > 0) {
        this.selection = [];
        this.render();
      } else if (this.openGroup) {
        this.openGroup = null;
        this.renderPins();
      } else if (this.panel !== "none") {
        this.panel = "none";
        this.render();
      } else if (this.mode) this.setAnnotating(false);
      else return;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key === "Enter" && this.mode && !this.pending && this.selection.length > 0 && !inside) {
      e.preventDefault();
      e.stopPropagation();
      void this.annotateElements(this.selection, this.selection[this.selection.length - 1] ?? null);
    }
  }
  /** While annotating, the app must not react to clicks. Alt-drag text selection still works. */
  onBlock(e) {
    if (!this.mode || this.inHost(e)) return;
    if (this.altSelecting && (e.type === "mousedown" || e.type === "mouseup")) return;
    e.preventDefault();
    e.stopPropagation();
  }
  onPointerDown(e) {
    if (this.pending && !this.inHost(e) && e.button === 0 && this.closesOnClickAway(this.pending)) {
      this.closePopover();
      if (this.mode) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    if (!this.mode || this.inHost(e) || e.button !== 0) return;
    if (this.pending) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.altKey && this.canNote("text")) {
      this.altSelecting = true;
      this.hover(null);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    this.down = { x: e.clientX, y: e.clientY, el: this.eventElement(e), shift: e.shiftKey };
  }
  onPointerMove(e) {
    if (!this.mode || this.pending || this.altSelecting) return;
    if (this.down) {
      const dx = e.clientX - this.down.x, dy = e.clientY - this.down.y;
      if (!this.dragging && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        if (!this.canNote("area")) {
          this.down = null;
          this.hover(null);
          return;
        }
        this.dragging = true;
        this.hover(null);
      }
      if (this.dragging) {
        const r = this.dragRect(e);
        this.ui.area.hidden = false;
        place(this.ui.area, r.x, r.y, r.width, r.height);
      }
      return;
    }
    this.hover(this.inHost(e) ? null : this.eventElement(e));
  }
  onPointerUp(e) {
    if (!this.mode) return;
    if (this.altSelecting) {
      this.altSelecting = false;
      setTimeout(() => void this.annotateSelection(), 0);
      return;
    }
    const down = this.down;
    if (!down) return;
    e.preventDefault();
    e.stopPropagation();
    this.down = null;
    if (this.dragging) {
      this.dragging = false;
      this.ui.area.hidden = true;
      const rect = this.dragRect(e, down);
      if (rect.width >= 4 && rect.height >= 4) void this.annotateArea(rect);
      return;
    }
    const el = down.el;
    if (!el || this.nodeInHost(el)) return;
    if (down.shift) {
      this.selection = this.selection.includes(el) ? this.selection.filter((s) => s !== el) : [...this.selection, el];
      this.render();
      return;
    }
    const els = this.selection.includes(el) ? this.selection : [...this.selection, el];
    void this.annotateElements(els, el);
  }
  dragRect(e, from = this.down) {
    const x = Math.min(from.x, e.clientX), y = Math.min(from.y, e.clientY);
    return { x, y, width: Math.abs(e.clientX - from.x), height: Math.abs(e.clientY - from.y) };
  }
  hover(el) {
    if (el === this.hovered) return;
    this.hovered = el;
    const token = ++this.hoverToken;
    if (!el) {
      this.ui.highlight.hidden = true;
      this.ui.label.hidden = true;
      return;
    }
    const tag = el.tagName.toLowerCase();
    this.ui.label.textContent = tag;
    this.positionHover();
    void this.registry.resolve(el).then((c) => {
      if (token === this.hoverToken && (c == null ? void 0 : c.name)) this.ui.label.textContent = `${c.name} \xB7 ${tag}`;
      this.positionHover();
    }).catch(() => {
    });
  }
  positionHover() {
    const el = this.hovered;
    if (!el || !el.isConnected) {
      this.ui.highlight.hidden = true;
      this.ui.label.hidden = true;
      return;
    }
    const r = el.getBoundingClientRect();
    this.ui.highlight.hidden = false;
    this.ui.label.hidden = false;
    place(this.ui.highlight, r.x, r.y, r.width, r.height);
    const labelY = r.y >= 26 ? r.y - 24 : r.bottom + 4;
    place(this.ui.label, Math.max(4, Math.min(r.x, innerWidth - this.ui.label.offsetWidth - 4)), labelY);
  }
  // ---- Capture ----
  async annotateElements(els, anchor) {
    this.selection = [];
    const infos = await Promise.all(els.map((el) => captureElement(el, this.capture)));
    const kept = els.filter((_, i) => infos[i]);
    const elements = infos.filter((e) => e !== null);
    if (!elements.length) {
      this.toast("That element can't be annotated (it's ignored or a password field).", true);
      this.render();
      return;
    }
    this.openPopover({ target: { kind: "element", elements }, anchor: anchor && kept.includes(anchor) ? anchor : kept[0] ?? null, els: kept });
  }
  async annotateArea(rect) {
    const target = await areaTarget(rect, document, this.capture);
    const first = target.kind === "area" ? target.elements[0] : void 0;
    this.openPopover({ target, anchor: first ? relocate(first) : null, scroll: { x: scrollX, y: scrollY } });
  }
  async annotateSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    await this.annotateRange(sel.getRangeAt(0).cloneRange());
  }
  async annotateRange(range) {
    var _a;
    if (this.nodeInHost(range.commonAncestorContainer)) return;
    const target = await textTarget(range, this.capture);
    if (!target || target.kind !== "text") {
      this.toast("That text can't be annotated.", true);
      return;
    }
    (_a = window.getSelection()) == null ? void 0 : _a.removeAllRanges();
    this.hideAsk();
    this.textRanges.set("", range);
    this.openPopover({ target, anchor: relocate(target.element) });
  }
  // ---- Comment button on selected text ----
  /** Shows the Comment button over the selected text, or hides it when there's nothing to offer. */
  offerSelection() {
    const sel = getSelection();
    if (this.mode || this.pending || !this.canNote("text") || !sel || sel.isCollapsed || sel.rangeCount === 0) {
      this.hideAsk();
      return;
    }
    const range = sel.getRangeAt(0);
    const node = range.commonAncestorContainer;
    const el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    const editing = el == null ? void 0 : el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]');
    if (!el || this.nodeInHost(node) || editing || !range.toString().trim()) {
      this.hideAsk();
      return;
    }
    this.askRange = range.cloneRange();
    this.ui.ask.hidden = false;
    this.positionAsk();
  }
  hideAsk() {
    this.askRange = null;
    this.ui.ask.hidden = true;
  }
  /** Centered above the selection, or below it near the top of the window. */
  positionAsk() {
    const range = this.askRange;
    if (!range || this.ui.ask.hidden) return;
    const r = range.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      this.hideAsk();
      return;
    }
    const w = this.ui.ask.offsetWidth || 100, ht = this.ui.ask.offsetHeight || 30;
    const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
    const y = r.top - ht - 8 >= 8 ? r.top - ht - 8 : r.bottom + 8;
    place(this.ui.ask, x, y);
  }
  // ---- Text notes: their words on the page ----
  /**
   * Where a text note's words are now: the cached range while it still holds the same
   * text, else found again inside the note's element. Null for other notes, or when the
   * words are gone from the page.
   */
  textRangeOf(key, target, anchor) {
    if (target.kind !== "text") return null;
    const want = target.text.replace(/\s+/g, " ").trim();
    const cached = this.textRanges.get(key);
    if (cached && cached.startContainer.isConnected && cached.toString().replace(/\s+/g, " ").trim().startsWith(want)) return cached;
    const found = (anchor == null ? void 0 : anchor.isConnected) ? findText(anchor, target.text) : null;
    if (found) this.textRanges.set(key, found);
    else this.textRanges.delete(key);
    return found;
  }
  /** A soft highlight on every text note's words, stronger on the note that's open. */
  renderMarks() {
    var _a, _b, _c;
    clear(this.ui.marks);
    const draw = (range, on) => {
      const seen = /* @__PURE__ */ new Set();
      for (const r of range.getClientRects()) {
        const k = `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;
        if (r.width < 1 || r.height < 1 || seen.has(k)) continue;
        seen.add(k);
        const box = h("div", { class: on ? "mark on" : "mark" });
        place(box, r.x, r.y, r.width, r.height);
        this.ui.marks.append(box);
      }
    };
    for (const a of this.store.all()) {
      if (a.target.kind !== "text") continue;
      const range = this.textRangeOf(a.id, a.target, this.anchorFor(a));
      if (range) draw(range, ((_a = this.pending) == null ? void 0 : _a.editing) === a.id);
    }
    for (const t of this.teamHere()) {
      if (t.annotation.target.kind !== "text") continue;
      const range = this.textRangeOf(`t:${t.annotation.id}`, t.annotation.target, this.anchorFor(t.annotation));
      if (range) draw(range, ((_c = (_b = this.pending) == null ? void 0 : _b.team) == null ? void 0 : _c.annotation.id) === t.annotation.id);
    }
    const p = this.pending;
    if (p && !p.editing && !p.team && p.target.kind === "text") {
      const range = this.textRangeOf("", p.target, p.anchor);
      if (range) draw(range, true);
    }
  }
  // ---- Popover ----
  openPopover(p) {
    var _a;
    this.hideAsk();
    if (!p.editing && !p.team) p.openedAt ??= Date.now();
    if (!p.editing && !p.team && p.target.kind !== "text") this.textRanges.delete("");
    this.pending = p;
    this.hover(null);
    this.panel = "none";
    this.render();
    (_a = this.ui.popover.querySelector("textarea")) == null ? void 0 : _a.focus();
    this.prepareFields();
    this.prepareImprove();
  }
  /** Works out which extra fields to show and loads select choices, redrawing the popover when ready. */
  prepareFields() {
    for (const f of this.options.noteFields ?? []) {
      void Promise.resolve().then(() => {
        var _a;
        return ((_a = f.visible) == null ? void 0 : _a.call(f)) ?? true;
      }).catch(() => false).then((v) => {
        if (this.fieldVisible.get(f.id) !== v) {
          this.fieldVisible.set(f.id, v);
          if (this.pending) this.renderPopover();
        }
      });
      if (f.kind === "select" && f.options && this.fieldState.get(f.id) !== "loading") {
        this.fieldState.set(f.id, "loading");
        f.options().then(
          (opts) => {
            const changed = JSON.stringify(this.fieldOptions.get(f.id)) !== JSON.stringify(opts);
            this.fieldOptions.set(f.id, opts);
            this.fieldState.delete(f.id);
            if (this.pending && changed) this.renderPopover();
          },
          () => {
            this.fieldState.set(f.id, "error");
            if (this.pending) this.renderPopover();
          }
        );
      }
    }
  }
  fieldValue(f, existing) {
    var _a, _b;
    const v = (_b = (_a = this.pending) == null ? void 0 : _a.values) == null ? void 0 : _b[f.id];
    if (v !== void 0) return v;
    try {
      return f.initial(existing ?? null);
    } catch {
      return f.kind === "checkbox" ? false : "";
    }
  }
  /** Extra fields shown for a new note (`existing` undefined) or the note being edited. */
  shownFields(existing) {
    const on = new Set(this.enabledHandlers().map((hd) => hd.name));
    return (this.options.noteFields ?? []).filter((f) => (this.fieldVisible.get(f.id) ?? false) && !(existing && f.newOnly) && (!f.handler || on.has(f.handler)));
  }
  fieldControls(existing) {
    const fields = this.shownFields(existing);
    if (fields.length === 0) return null;
    const set = (f, v) => {
      if (this.pending) this.pending.values = { ...this.pending.values, [f.id]: v };
    };
    const controls = fields.map((f) => {
      const id = `aui-field-${f.id}`;
      const value = this.fieldValue(f, existing);
      if (f.kind === "checkbox") {
        const box = h("input", { type: "checkbox", id, checked: value === true, "data-field": f.id, onchange: () => set(f, box.checked) });
        return h("label", { class: "nf-check", for: id }, box, h("span", {}, f.label));
      }
      const list2 = this.fieldOptions.get(f.id) ?? [];
      const state = this.fieldState.get(f.id);
      const loading = !this.fieldOptions.has(f.id) && state !== "error";
      const known = list2.some((o) => o.value === value);
      const select = h(
        "select",
        { id, "data-field": f.id, onchange: () => set(f, select.value), disabled: loading && !known },
        ...known || value === "" ? [] : [h("option", { value: String(value), selected: true }, loading ? "Loading\u2026" : String(value))],
        ...list2.map((o) => h("option", { value: o.value, selected: o.value === value }, o.label))
      );
      return h(
        "label",
        { class: "nf-select", for: id },
        h("span", {}, f.label),
        h("span", { class: "select" }, select, icon("chevron", 14)),
        state === "error" ? h("span", { class: "nf-error" }, "Couldn't load choices") : null
      );
    });
    return h("div", { class: "note-fields" }, ...controls);
  }
  /** The note with every visible extra field's value applied. */
  withFields(a, existing) {
    let note = a;
    const values = {};
    for (const f of this.shownFields(existing)) {
      const v = this.fieldValue(f, existing);
      values[f.id] = v;
      if (f.apply) {
        try {
          note = f.apply(note, v);
        } catch {
        }
      }
    }
    return { note, values };
  }
  /**
   * Whether a click away may close the card: not while it's working, and not when closing would
   * lose something typed (a new note, an edited comment or fields, a follow-up, a reason).
   */
  closesOnClickAway(p) {
    var _a, _b, _c, _d, _e;
    if (p.deleting || p.improve || ((_a = p.menu) == null ? void 0 : _a.busy) || this.saving || this.teamBusy) return false;
    if ((_b = this.teamReopen) == null ? void 0 : _b.text.trim()) return false;
    if (((_c = p.followUp) == null ? void 0 : _c.trim()) || p.report !== void 0) return false;
    const draft = (_d = p.draft) == null ? void 0 : _d.trim();
    if (!p.editing) return !!p.team || !draft;
    return draft === void 0 || draft === (((_e = this.store.get(p.editing)) == null ? void 0 : _e.comment) ?? "").trim();
  }
  closePopover() {
    this.pending = null;
    this.render();
  }
  /** A new note before its screenshot and details: the comment, page and target, and its step when a flow is recording. */
  baseNote(p, text) {
    var _a, _b;
    const page = pageInfo(window, this.registry);
    const keep = (_a = this.options.privacy) == null ? void 0 : _a.keepUrlParams;
    if (keep == null ? void 0 : keep.length) page.url = withParams(page.url, location.search, keep);
    const target = ((_b = this.options.capture) == null ? void 0 : _b.source) === false ? withoutSource(p.target) : p.target;
    let a = createAnnotation({ comment: text, page, target });
    const run = this.flowRun;
    if (run) {
      const step = Math.max(0, ...this.store.all().filter((x) => {
        var _a2;
        return ((_a2 = x.flow) == null ? void 0 : _a2.id) === run.id;
      }).map((x) => x.flow.step)) + 1;
      a = { ...a, flow: { id: run.id, step, t: Math.max(0, (p.openedAt ?? Date.now()) - run.startedAt) } };
    }
    return a;
  }
  /** Adds the host's extras (screenshot, build, details) to a new note. On failure the note goes without them. */
  async enrichNew(p, a) {
    var _a;
    if (!this.options.enrich) return a;
    try {
      const words = this.textRangeOf(p.editing ?? "", p.target, p.anchor);
      const t = p.target;
      return await this.options.enrich(a, {
        // The first element, as everywhere else (pins, tickets), not the last one clicked.
        anchor: ((_a = p.els) == null ? void 0 : _a[0]) ?? p.anchor,
        color: this.settings.color || DEFAULT_ANNOTATION_COLOR,
        hideUi: () => this.hideUi(),
        region: () => {
          if (t.kind === "area") {
            const s = p.scroll ?? { x: scrollX, y: scrollY };
            return { x: t.rect.x - (scrollX - s.x), y: t.rect.y - (scrollY - s.y), width: t.rect.width, height: t.rect.height };
          }
          if (!(words == null ? void 0 : words.startContainer.isConnected)) return null;
          const r = words.getBoundingClientRect();
          return r.width || r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
        },
        regions: () => p.els && p.els.length > 1 ? p.els.map((el, i) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, n: i + 1, on: el.isConnected && (r.width > 0 || r.height > 0) };
        }).filter((r) => r.on).map(({ on: _, ...r }) => r) : []
      });
    } catch {
      return a;
    }
  }
  /** The ticket fields the tester has in the popover, with the team's severity mapping; none when empty. */
  withReport(a, p) {
    var _a;
    if (p.report === void 0) return a;
    const rules = (_a = this.improveSettings) == null ? void 0 : _a.rules;
    const report = rules ? applyRules(a, p.report, rules, { formatTitle: false }) : p.report;
    if (emptyReport(report)) {
      const { report: _r, ...rest } = a;
      return rest;
    }
    return { ...a, report };
  }
  /** Required sections the note is missing, by label. */
  missing(p, existing) {
    var _a;
    const rules = (_a = this.improveSettings) == null ? void 0 : _a.rules;
    return rules ? missingSections(p.report ?? (existing == null ? void 0 : existing.report), rules) : [];
  }
  /** Every new note gets a draft before it's added (the team's "Improve on every note"). */
  autoImprove(p) {
    const s = this.improveSettings;
    return !!(s == null ? void 0 : s.model) && !!s.rules.improveEvery && !p.editing && !p.improve && p.report === void 0;
  }
  /** New notes can be sent to Claude as they're added: the toolbar has the agent and the pairing is usable. */
  sendsNewNotes() {
    const link = this.options.agentLink;
    const agent = this.siteAgent();
    if (!link || !agent || agent.name !== "mcp" || this.available.get(agent.name) === false) return false;
    const st = link.state();
    return st.reachable !== false && !st.sessionEnded;
  }
  async save(comment, opts = {}) {
    var _a, _b, _c, _d, _e;
    const p = this.pending;
    const text = comment.trim();
    if (!p || !text || this.saving) return;
    if (this.autoImprove(p)) {
      void this.improve(text);
      return;
    }
    const existing = p.editing ? this.store.get(p.editing) : void 0;
    if (this.missing(p, existing).length) {
      p.form = true;
      this.renderPopover();
      return;
    }
    if (p.editing) {
      if (!existing) return;
      const { note, values } = this.withFields(this.withReport({ ...existing, comment: text }, p), existing);
      this.store.update(p.editing, note);
      this.pending = null;
      this.render();
      (_b = (_a = this.options).afterSave) == null ? void 0 : _b.call(_a, note, values, this);
      return;
    }
    const enriched = p.enriched;
    const fields = this.withFields(this.withReport(enriched ? { ...enriched, comment: text } : this.baseNote(p, text), p), void 0);
    let a = fields.note;
    this.pending = null;
    this.render();
    if (!enriched && this.options.enrich) {
      this.saving = true;
      try {
        a = await this.enrichNew(p, a);
      } finally {
        this.saving = false;
      }
    }
    this.anchors.set(a.id, ((_c = p.els) == null ? void 0 : _c[0]) ?? p.anchor);
    if (p.els && p.els.length > 1) this.targetEls.set(a.id, p.els);
    const words = this.textRanges.get("");
    if (words && p.target.kind === "text") this.textRanges.set(a.id, words);
    this.textRanges.delete("");
    this.store.add(a);
    (_e = (_d = this.options).afterSave) == null ? void 0 : _e.call(_d, a, fields.values, this);
    if (opts.send) {
      const agent = this.siteAgent();
      if (agent) void this.sendWith(agent, [a.id]);
    }
  }
  // ---- Improve ----
  /** Loads the team's rules and the model each time a popover opens, redrawing when they change. */
  prepareImprove() {
    const host = this.options.improve;
    if (!host) return;
    void host.settings().catch(() => null).then((s) => {
      var _a;
      const changed = JSON.stringify(s) !== JSON.stringify(this.improveSettings);
      this.improveSettings = s;
      const p = this.pending;
      if (((_a = p == null ? void 0 : p.improve) == null ? void 0 : _a.state) === "connect" && (s == null ? void 0 : s.model)) {
        p.improve = void 0;
        void this.improve(p.draft ?? "");
        return;
      }
      if (changed && p) this.renderPopover();
    });
  }
  /** While the "Connect AI" card is open, coming back to the page checks for the new model. */
  watchConnect() {
    if (this.connectWatch) return;
    this.connectWatch = () => {
      var _a, _b;
      if (((_b = (_a = this.pending) == null ? void 0 : _a.improve) == null ? void 0 : _b.state) !== "connect") {
        this.stopConnectWatch();
        return;
      }
      if (document.visibilityState === "visible") this.prepareImprove();
    };
    window.addEventListener("focus", this.connectWatch);
    document.addEventListener("visibilitychange", this.connectWatch);
  }
  stopConnectWatch() {
    if (!this.connectWatch) return;
    window.removeEventListener("focus", this.connectWatch);
    document.removeEventListener("visibilitychange", this.connectWatch);
    this.connectWatch = null;
  }
  /**
   * Where Improve can rewrite a sent note: each destination that filed it and can update the
   * record, when the note is the only one there (a batch issue holds other notes too).
   */
  refilers(a) {
    if (!a || a.flow) return [];
    const links = filedLinks(a);
    return this.handlers.filter((hd) => hd.refile && links[hd.name]).filter((hd) => !this.store.all().some((o) => o.id !== a.id && filedLinks(o)[hd.name] === links[hd.name])).map((hd) => ({ hd, url: links[hd.name] }));
  }
  /** Use this on a sent note: keeps the draft on the note and rewrites its issues to match. */
  async refileNote(p, a, draft) {
    var _a, _b;
    const rules = (_a = this.improveSettings) == null ? void 0 : _a.rules;
    const report = rules ? applyRules(a, draft, rules, { formatTitle: false }) : draft;
    const next = { ...a, report };
    const targets = this.refilers(a);
    p.improve = { state: "updating", run: (((_b = p.improve) == null ? void 0 : _b.run) ?? 0) + 1 };
    this.renderPopover();
    const errors = [];
    const done2 = [];
    for (const { hd, url } of targets) {
      try {
        const r = await hd.refile([next], { toMarkdown }, { [a.id]: a.report });
        if (r.ok) done2.push(linkLabel(url));
        else errors.push(r.message ?? `Couldn't update ${linkLabel(url)}.`);
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e));
      }
    }
    if (done2.length) this.store.update(a.id, { report });
    if (this.pending === p) {
      p.improve = void 0;
      p.report = void 0;
      this.renderPopover();
    }
    if (errors.length) this.toast(errors.join(" "), true);
    else this.toast(`Updated ${done2.join(" and ")} with the improved ticket.`);
  }
  /** Drafts the ticket fields with the model; the popover shows the draft to confirm. */
  async improve(text, clarified) {
    var _a, _b, _c, _d;
    const p = this.pending;
    const host = this.options.improve;
    if (!p || !host || !text.trim() || p.team) return;
    if (!((_a = this.improveSettings) == null ? void 0 : _a.model)) {
      if (!((_b = this.improveSettings) == null ? void 0 : _b.connect)) return;
      p.draft = text;
      p.improve = { state: "connect", run: (((_c = p.improve) == null ? void 0 : _c.run) ?? 0) + 1 };
      this.renderPopover();
      return;
    }
    const run = (((_d = p.improve) == null ? void 0 : _d.run) ?? 0) + 1;
    p.draft = text;
    p.improve = { state: "working", run };
    this.renderPopover();
    const current = () => {
      var _a2;
      return this.pending === p && ((_a2 = p.improve) == null ? void 0 : _a2.run) === run;
    };
    try {
      let note;
      if (p.editing) {
        const existing = this.store.get(p.editing);
        if (!existing) return;
        note = { ...existing, comment: text.trim() };
      } else {
        p.enriched ??= await this.enrichNew(p, this.baseNote(p, text.trim()));
        if (!current()) return;
        note = { ...p.enriched, comment: text.trim() };
      }
      const flow = note.flow;
      const flowSteps = flow ? this.store.all().filter((x) => {
        var _a2;
        return ((_a2 = x.flow) == null ? void 0 : _a2.id) === flow.id && x.flow.step < flow.step;
      }).sort((x, y) => x.flow.step - y.flow.step).map((x) => x.comment) : [];
      const draft = await host.run(note, { flowSteps, ...clarified ? { clarified } : {} });
      if (!current()) return;
      p.improve = { state: "ready", draft, run };
    } catch (e) {
      if (!current()) return;
      p.improve = { state: "error", error: e instanceof Error ? e.message : String(e), run };
    }
    this.renderPopover();
  }
  /** Use this: keep the draft and save. Edit: open it in the form. Keep mine: drop it. */
  decide(p, how) {
    var _a, _b, _c;
    const draft = (_b = (_a = p.improve) == null ? void 0 : _a.draft) == null ? void 0 : _b.report;
    const sent = this.sentImprove(p);
    if (sent && how === "use") {
      void this.refileNote(p, sent, { ...draft });
      return;
    }
    p.improve = void 0;
    if (sent) {
      this.renderPopover();
      return;
    }
    if (how === "keep") {
      p.report ??= {};
      this.renderPopover();
      return;
    }
    p.report = { ...draft };
    if (how === "edit") {
      p.form = true;
      this.renderPopover();
      (_c = this.ui.popover.querySelector('[data-report="title"]')) == null ? void 0 : _c.focus();
      return;
    }
    void this.save(p.draft ?? "");
  }
  /** The sent note Improve is working on, or undefined for a note that isn't sent yet. */
  sentImprove(p) {
    const a = p.editing ? this.store.get(p.editing) : void 0;
    return a && !isUnsent(a) ? a : void 0;
  }
  improveCard(p, imp, existing) {
    var _a, _b, _c, _d;
    const model = (_a = this.improveSettings) == null ? void 0 : _a.model;
    const privacy = model ? h("div", { class: "imp-privacy" }, model.privacy) : null;
    const sent = this.sentImprove(p);
    const records = sent ? this.refilers(sent).map((x) => linkLabel(x.url)) : [];
    if (imp.state === "connect") {
      this.watchConnect();
      return h(
        "div",
        { class: "imp-card connect", "data-improve": "connect" },
        h("div", { class: "reply-head" }, icon("sparkle", 12), "Improve with AI"),
        h("div", { class: "imp-text" }, sent ? `Connect an AI and it rewrites ${records.join(" and ") || "the ticket"} from this note: a clear title, Expected and Actual, steps and a severity. You check the draft before the ticket changes.` : "Connect an AI and it turns this note into a clear ticket: a title, Expected and Actual, steps and a severity. You check the draft before anything is sent."),
        h("div", { class: "imp-privacy" }, "Takes a minute: pick a provider and paste its key. Come back here when you're done."),
        h(
          "div",
          { class: "actions" },
          h("span", { class: "spacer" }),
          h("button", { class: "btn sm ghost", onclick: () => {
            p.improve = void 0;
            this.stopConnectWatch();
            this.renderPopover();
          } }, "Not now"),
          h("button", {
            class: "btn sm primary",
            "data-action": "connect-ai",
            onclick: () => {
              var _a2, _b2;
              return (_b2 = (_a2 = this.options.improve) == null ? void 0 : _a2.setup) == null ? void 0 : _b2.call(_a2);
            }
          }, icon("sparkle", 13), "Connect AI")
        )
      );
    }
    if (imp.state === "updating") {
      return h(
        "div",
        { class: "imp-card working", role: "status" },
        h("div", { class: "reply-head" }, h("span", { class: "spinner" }), `Updating ${records.join(" and ") || "the ticket"}\u2026`),
        h("div", { class: "imp-skel" }, h("i"), h("i"))
      );
    }
    if (imp.state === "working") {
      return h(
        "div",
        { class: "imp-card working", role: "status" },
        h("div", { class: "reply-head" }, icon("sparkle", 12), `Drafting with ${(model == null ? void 0 : model.label) ?? "the model"}\u2026`),
        h("div", { class: "imp-skel" }, h("i"), h("i"), h("i")),
        privacy,
        h(
          "div",
          { class: "actions" },
          h("span", { class: "spacer" }),
          h("button", { class: "btn sm ghost", onclick: () => {
            p.improve = void 0;
            this.renderPopover();
          } }, "Cancel")
        )
      );
    }
    if (imp.state === "error") {
      return h(
        "div",
        { class: "imp-card error", role: "alert" },
        h("div", { class: "reply-head" }, icon("warning", 12), "Couldn't draft"),
        h("div", { class: "imp-text" }, imp.error ?? "Something went wrong."),
        h(
          "div",
          { class: "actions" },
          ((_b = this.options.improve) == null ? void 0 : _b.setup) ? h("button", { class: "btn sm ghost", onclick: () => this.options.improve.setup() }, "Settings") : null,
          h("span", { class: "spacer" }),
          h("button", { class: "btn sm ghost", onclick: () => this.decide(p, "keep") }, "Keep mine"),
          h("button", { class: "btn sm", onclick: () => void this.improve(p.draft ?? "") }, "Try again")
        )
      );
    }
    const d = imp.draft;
    const r = d.report ?? {};
    const rules = (_c = this.improveSettings) == null ? void 0 : _c.rules;
    const question = d.question ? h(
      "div",
      { class: "imp-question" },
      h("div", { class: "imp-q" }, d.question),
      h(
        "div",
        { class: "imp-opts" },
        ...(d.options ?? []).map((o) => h("button", {
          class: "btn sm opt",
          type: "button",
          onclick: () => void this.improve(p.draft ?? "", { question: d.question, answer: o })
        }, o)),
        h("button", { class: "btn sm ghost opt", type: "button", onclick: () => {
          d.question = void 0;
          this.renderPopover();
        } }, "Skip")
      )
    ) : null;
    const severity = rules ? h(
      "select",
      {
        class: "imp-sev",
        "aria-label": "Severity",
        title: r.severityReason ?? "",
        onchange: (e) => {
          r.severity = e.target.value || void 0;
          r.severityReason = r.severity ? "Changed by the tester." : void 0;
          this.renderPopover();
        }
      },
      h("option", { value: "", selected: !r.severity }, "No severity"),
      ...rules.severities.map((s) => h("option", { value: s.name, selected: s.name === r.severity, title: s.definition }, s.name))
    ) : null;
    const missing = sent ? [] : this.missing({ ...p, report: r }, existing);
    return h(
      "div",
      { class: "imp-card ready" },
      h("div", { class: "reply-head" }, icon("sparkle", 12), "Suggested ticket"),
      question,
      r.title ? h("div", { class: "imp-title" }, r.title) : null,
      r.summary ? h("div", { class: "imp-text" }, r.summary) : null,
      r.expected || r.actual ? h(
        "dl",
        { class: "imp-ea" },
        ...r.expected ? [h("dt", {}, "Expected"), h("dd", {}, r.expected)] : [],
        ...r.actual ? [h("dt", {}, "Actual"), h("dd", {}, r.actual)] : []
      ) : null,
      ((_d = r.steps) == null ? void 0 : _d.length) ? h("ol", { class: "imp-steps" }, ...r.steps.map((s) => h("li", {}, s))) : null,
      h(
        "div",
        { class: "imp-meta" },
        severity ? h("span", { class: "imp-chip", title: r.severityReason ?? "" }, severity, icon("chevron", 12)) : null,
        r.type ? h("span", { class: "imp-type" }, r.type) : null
      ),
      h("div", { class: "imp-orig" }, h("b", {}, "Your note: "), p.draft ?? (sent == null ? void 0 : sent.comment) ?? ""),
      privacy,
      missing.length ? h("div", { class: "imp-missing" }, `Your team needs ${missing.join(" and ")}: choose Edit to add ${missing.length > 1 ? "them" : "it"}.`) : null,
      h(
        "div",
        { class: "actions" },
        h("span", { class: "spacer" }),
        h("button", { class: "btn sm ghost", "data-action": "improve-keep", onclick: () => this.decide(p, "keep") }, sent ? "Keep as is" : "Keep mine"),
        sent ? null : h("button", { class: "btn sm", "data-action": "improve-edit", onclick: () => this.decide(p, "edit") }, "Edit"),
        h("button", {
          class: "btn sm primary",
          "data-action": "improve-use",
          disabled: missing.length > 0,
          title: sent ? `Rewrites ${records.join(" and ")} with this draft` : "",
          onclick: () => this.decide(p, "use")
        }, sent ? `Update ${records.join(" and ")}` : "Use this")
      )
    );
  }
  /** The ticket fields as a form: no model needed. */
  reportForm(p, existing) {
    var _a, _b;
    const rules = (_a = this.improveSettings) == null ? void 0 : _a.rules;
    const r = p.report ?? (existing == null ? void 0 : existing.report) ?? {};
    const set = (patch) => {
      p.report = { ...p.report ?? (existing == null ? void 0 : existing.report) ?? {}, ...patch };
    };
    const required = new Set((rules == null ? void 0 : rules.required) ?? []);
    const label = (text, key) => h("span", {}, text, required.has(key) ? h("i", { class: "req", "aria-hidden": "true" }, " *") : null);
    const area = (key, text, placeholder) => {
      const el = h("textarea", {
        rows: 2,
        placeholder,
        "data-report": key,
        "aria-required": String(required.has(key)),
        value: r[key] ?? "",
        oninput: () => {
          set({ [key]: el.value });
          this.refreshSubmit(p, existing);
        }
      });
      return h("label", { class: "rf-row" }, label(text, key), el);
    };
    const title = h("input", { type: "text", placeholder: "Leave empty for the usual title", "data-report": "title", value: r.title ?? "", oninput: () => set({ title: title.value }) });
    const steps = h("textarea", {
      rows: 3,
      placeholder: "One step per line",
      "data-report": "steps",
      value: (r.steps ?? []).join("\n"),
      oninput: () => {
        set({ steps: steps.value.split("\n") });
        this.refreshSubmit(p, existing);
      }
    });
    const sev = h("select", {
      "data-report": "severity",
      onchange: () => {
        set({ severity: sev.value || void 0, severityReason: void 0 });
        this.refreshSubmit(p, existing);
      }
    }, h("option", { value: "" }, "\u2014"), ...((rules == null ? void 0 : rules.severities) ?? []).map((s) => h("option", { value: s.name, selected: s.name === r.severity, title: s.definition }, s.name)));
    const type = h(
      "select",
      { "data-report": "type", onchange: () => set({ type: type.value || void 0 }) },
      h("option", { value: "" }, "\u2014"),
      ...((rules == null ? void 0 : rules.types) ?? []).map((t) => h("option", { value: t, selected: t === r.type }, t))
    );
    const sevHelp = (_b = rules == null ? void 0 : rules.severities.find((s) => s.name === r.severity)) == null ? void 0 : _b.definition;
    return h(
      "div",
      { class: "report-form" },
      h("label", { class: "rf-row" }, h("span", {}, "Title"), title),
      area("expected", "Expected", "What should happen"),
      area("actual", "Actual", "What happens now"),
      h("label", { class: "rf-row" }, label("Steps", "steps"), steps),
      h(
        "div",
        { class: "rf-pair" },
        h("label", { class: "nf-select" }, label("Severity", "severity"), h("span", { class: "select" }, sev, icon("chevron", 14))),
        h("label", { class: "nf-select" }, h("span", {}, "Type"), h("span", { class: "select" }, type, icon("chevron", 14)))
      ),
      sevHelp ? h("div", { class: "rf-help" }, sevHelp) : null
    );
  }
  /** Enables the save button once the required sections are filled, without redrawing the form. */
  refreshSubmit(p, existing) {
    const btn = this.ui.popover.querySelector('[data-action="save-note"]');
    const missing = this.missing(p, existing);
    if (btn) btn.disabled = !(p.draft ?? (existing == null ? void 0 : existing.comment) ?? "").trim() || missing.length > 0;
    const hint = this.ui.popover.querySelector(".rf-missing");
    if (hint) {
      hint.textContent = missing.length ? `Your team needs ${missing.join(", ")}.` : "";
      hint.hidden = missing.length === 0;
    }
  }
  /** A sent note's ticket fields, read-only. */
  reportView(r) {
    var _a;
    return h(
      "div",
      { class: "imp-card view" },
      r.title ? h("div", { class: "imp-title" }, r.title) : null,
      r.expected || r.actual ? h(
        "dl",
        { class: "imp-ea" },
        ...r.expected ? [h("dt", {}, "Expected"), h("dd", {}, r.expected)] : [],
        ...r.actual ? [h("dt", {}, "Actual"), h("dd", {}, r.actual)] : []
      ) : null,
      ((_a = r.steps) == null ? void 0 : _a.length) ? h("ol", { class: "imp-steps" }, ...r.steps.map((s) => h("li", {}, s))) : null,
      severityLabel(r) ? h("div", { class: "imp-meta" }, h("span", { class: "imp-type", title: r.severityReason ?? "" }, severityLabel(r))) : null
    );
  }
  renderPopover() {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const pop = this.ui.popover;
    const p = this.pending;
    const focused = this.shadow.activeElement;
    const caret = focused instanceof HTMLTextAreaElement && pop.contains(focused) && !focused.dataset.report ? focused.selectionStart : null;
    const focusedField = focused instanceof HTMLElement && pop.contains(focused) ? focused.dataset.field : void 0;
    const focusedReport = focused instanceof HTMLElement && pop.contains(focused) ? focused.dataset.report : void 0;
    clear(pop);
    if (!p) {
      pop.hidden = true;
      return;
    }
    if (p.team) {
      this.renderTeamCard(p, p.team);
      return;
    }
    const existing = p.editing ? this.store.get(p.editing) : void 0;
    const { title, sub } = describeTarget(p.target);
    const editable = !existing || isUnsent(existing);
    const links = existing ? Object.entries(filedLinks(existing)) : [];
    const shot = existing == null ? void 0 : existing.screenshot;
    const settings = this.improveSettings;
    const model = (settings == null ? void 0 : settings.model) ?? null;
    const refile = !editable && existing && !existing.ask ? this.refilers(existing) : [];
    const imp = editable || refile.length ? p.improve : void 0;
    const offerImprove = !!model || !!(settings == null ? void 0 : settings.connect);
    const textarea = h("textarea", {
      placeholder: "What should change?",
      "aria-label": "Comment",
      value: p.draft ?? (existing == null ? void 0 : existing.comment) ?? "",
      readonly: !editable,
      onkeydown: (e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && e.shiftKey) {
          e.preventDefault();
          if (offerImprove) void this.improve(textarea.value);
          return;
        }
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          void this.save(textarea.value);
        }
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          this.closePopover();
        }
      }
    });
    const missing = editable ? this.missing(p, existing) : [];
    const submit = editable && !imp ? h("button", {
      class: `btn sm ${this.sendsNewNotes() ? "ghost" : "primary"}`,
      "data-action": "save-note",
      disabled: !textarea.value.trim() || missing.length > 0,
      onclick: () => void this.save(textarea.value)
    }, existing ? "Save" : "Add note") : null;
    const addSend = !existing && editable && !imp && this.sendsNewNotes() ? h("button", {
      class: "btn sm primary",
      "data-action": "save-send",
      disabled: !textarea.value.trim() || missing.length > 0,
      title: `Add the note and send it to your ${((_a = this.options.agentLink) == null ? void 0 : _a.state().agent) ?? "coding agent"} session`,
      onclick: () => void this.save(textarea.value, { send: true })
    }, `Add & send to ${shortAgent((_b = this.options.agentLink) == null ? void 0 : _b.state().agent)}`) : null;
    textarea.addEventListener("input", () => {
      p.draft = textarea.value;
      if (submit) submit.disabled = !textarea.value.trim() || this.missing(p, existing).length > 0;
      if (addSend) addSend.disabled = !textarea.value.trim() || this.missing(p, existing).length > 0;
      if (improveBtn) improveBtn.disabled = !textarea.value.trim();
    });
    const isMac2 = isMacLike();
    const showForm = editable && !imp && !!settings && (p.form || missing.length > 0 || p.report === void 0 && !!(existing == null ? void 0 : existing.report) && !emptyReport(existing.report));
    const shortcut = isMac2 ? "\u2318\u21E7\u21B5" : "Ctrl+Shift+Enter";
    const improveBtn = editable && !imp && offerImprove ? h("button", {
      class: "btn sm ghost imp-btn",
      "data-action": "improve",
      disabled: !textarea.value.trim(),
      title: model ? `${model.privacy} (${shortcut})` : `Turn this note into a clear ticket with AI (${shortcut})`,
      onclick: () => void this.improve(textarea.value)
    }, icon("sparkle", 14), "Improve") : refile.length && !imp && offerImprove ? h("button", {
      class: "btn sm ghost imp-btn",
      "data-action": "improve",
      title: `Rewrite ${refile.map((x) => linkLabel(x.url)).join(" and ")} with AI: a clear title, Expected and Actual, steps and a severity. You check it first.`,
      onclick: () => void this.improve(existing.comment)
    }, icon("sparkle", 14), "Improve ticket") : null;
    const formBtn = editable && !imp && settings && !showForm ? h("button", { class: "btn sm ghost", "data-action": "ticket-fields", onclick: () => {
      var _a2;
      p.form = true;
      this.renderPopover();
      (_a2 = this.ui.popover.querySelector('[data-report="expected"]')) == null ? void 0 : _a2.focus();
    } }, "Expected / Actual") : null;
    const improveRow = improveBtn || formBtn ? h(
      "div",
      { class: "imp-row" },
      improveBtn,
      formBtn,
      h("span", { class: "spacer" }),
      model && (settings == null ? void 0 : settings.rules.improveEvery) && !existing ? h("span", { class: "imp-note" }, "Every note gets a draft") : null
    ) : null;
    const parts = [
      h(
        "div",
        { class: "head" },
        existing ? h(
          "span",
          { class: `kind pinned ${pinState(existing)}`, "aria-label": `Note ${this.store.all().findIndex((a) => a.id === existing.id) + 1}` },
          this.store.all().findIndex((a) => a.id === existing.id) + 1
        ) : h("span", { class: "kind" }, icon(KIND_ICON[p.target.kind], 15)),
        h("div", { class: "titles" }, h("div", { class: "title" }, title), h("div", { class: "sub" }, sub)),
        existing && existing.status !== "draft" ? h("div", { class: `status${existing.ask ? " asking" : ""}` }, h("i", { class: `s-${existing.status}` }), statusLabel(existing, agentWho(this.handlers, existing))) : null,
        existing && !imp && !p.confirmDelete ? (() => {
          const t = this.teamFor(existing);
          return t ? this.quickCheck(t) : null;
        })() : null,
        existing && !imp && !p.confirmDelete ? this.noteMenu(p, existing, this.teamFor(existing)) : null
      ),
      existing && primaryInfo(existing.target) && !this.anchorFor(existing) ? this.elsewhere(existing) : null,
      // While drafting or confirming, the card stands in for the comment box; the comment is kept.
      imp ? this.improveCard(p, imp, existing) : h(
        "div",
        { class: "compose" },
        textarea,
        editable ? h("span", { class: "hint" }, h("span", { class: "kbd" }, isMac2 ? "\u2318\u21B5" : "Ctrl \u21B5"), "to save") : null
      ),
      imp ? null : improveRow,
      showForm ? this.reportForm(p, existing) : null,
      showForm ? h("div", { class: "rf-missing", hidden: missing.length === 0 }, missing.length ? `Your team needs ${missing.join(", ")}.` : "") : null,
      !imp && !editable && (existing == null ? void 0 : existing.report) && !emptyReport(existing.report) ? this.reportView(existing.report) : null,
      editable && !imp ? this.fieldControls(existing) : null,
      // Added to or removed from the ⋯ menu; the first is large, later ones in a row under it.
      shot ? h(
        "div",
        { class: "shot" },
        shotPreview(shot),
        ((_c = existing == null ? void 0 : existing.moreScreenshots) == null ? void 0 : _c.length) ? h("div", { class: "shot-more" }, ...existing.moreScreenshots.map((s, i) => shotPreview(s, i + 2))) : null
      ) : null,
      links.length > 0 ? h("div", { class: "filed" }, "Filed as ", ...links.map(([, url]) => h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, linkLabel(url)))) : null,
      // Filed as a ticket the team works on (or picked from one): deployed, fixed, not fixed.
      existing && !p.confirmDelete ? (() => {
        const t = this.teamFor(existing);
        return t ? this.teamFlowBox(t) : null;
      })() : null,
      // The conversation since sending; handlers without follow-ups just show the latest reply.
      ((_d = existing == null ? void 0 : existing.thread) == null ? void 0 : _d.length) ? this.threadBox(existing) : (existing == null ? void 0 : existing.reply) ? h("div", { class: "reply-box" }, h("div", { class: "reply-head" }, icon("sparkle", 12), "Reply"), h("div", { class: "reply" }, existing.reply)) : null,
      (existing == null ? void 0 : existing.ask) ? this.askBox(existing, existing.ask, p) : null,
      existing && !existing.ask ? this.followUpBox(existing, p) : null,
      existing && p.confirmDelete ? this.confirmDeleteBox(existing, p) : null,
      // Delete is in the ⋯ menu; a click away or Escape closes the card.
      p.confirmDelete || imp ? null : this.noteActions([
        submit,
        addSend,
        // A saved note the agent hasn't had yet (e.g. filed to Jira, or picked from a teammate): send just this one.
        (() => {
          const agent = existing && !existing.flow ? this.siteAgent() : void 0;
          if (!agent || !isUnsent(existing, agent)) return null;
          const sending = this.sending.has(agent.name);
          return h("button", {
            class: "btn sm primary",
            type: "button",
            "data-action": "send-note",
            "data-handler": agent.name,
            disabled: sending || this.available.get(agent.name) === false,
            title: `Send this note to ${agent.label.replace(/^Send to /, "")}`,
            onclick: async () => {
              if (editable && textarea.value.trim() && textarea.value.trim() !== existing.comment) await this.save(textarea.value);
              await this.sendWith(agent, [existing.id]);
            }
          }, sending ? h("span", { class: "spinner" }) : icon(handlerIcon(agent), 13), sending ? "Sending\u2026" : agent.label);
        })()
      ])
    ];
    for (const n of parts) if (n) pop.append(n);
    pop.hidden = false;
    this.positionPopover();
    if (caret !== null && !imp) {
      textarea.focus();
      textarea.setSelectionRange(caret, caret);
    } else if (focusedReport) (_e = pop.querySelector(`[data-report="${focusedReport}"]`)) == null ? void 0 : _e.focus();
    else if (focusedField) (_f = pop.querySelector(`[data-field="${focusedField}"]`)) == null ? void 0 : _f.focus();
    else if ((imp == null ? void 0 : imp.state) === "ready") (_h = pop.querySelector(((_g = imp.draft) == null ? void 0 : _g.question) ? ".imp-opts .opt" : '[data-action="improve-use"]')) == null ? void 0 : _h.focus();
    if (p.menu) this.focusMenu();
  }
  /** The note card's main actions (Save, Send to…), on the right; none when there's nothing to do. */
  noteActions(main) {
    const primary = main.filter((b) => !!b);
    return primary.length ? h("div", { class: "actions" }, h("span", { class: "spacer" }), ...primary) : null;
  }
  /** For each destination that can delete what it filed, the notes whose records would go with these. */
  unfilePlan(ids) {
    const notes = ids.map((id) => this.store.get(id)).filter((a) => !!a);
    return this.handlers.filter((hd) => hd.unfile).map((hd) => ({ hd, notes: filedToDelete(notes, this.store.all(), hd.name) })).filter((x) => x.notes.length > 0);
  }
  /** Deletes a note. A note filed somewhere that can delete it too (a Jira issue) asks first, in its popover. */
  deleteNote(a, el) {
    var _a, _b;
    if (this.unfilePlan([a.id]).length === 0) {
      this.store.remove([a.id]);
      if (((_a = this.pending) == null ? void 0 : _a.editing) === a.id) this.closePopover();
      const kept = Object.values(filedLinks(a)).map(linkLabel);
      if (kept.length) this.toast(`Deleted the note. ${kept.join(", ")} stays: it ${a.flow ? "holds the recorded flow" : "holds other notes too"}.`);
      return;
    }
    if (((_b = this.pending) == null ? void 0 : _b.editing) !== a.id) this.openPopover({ target: a.target, anchor: el === void 0 ? this.anchorFor(a) : el, editing: a.id });
    this.pending.confirmDelete = true;
    this.renderPopover();
  }
  /** "Also delete SHOP-142 in Jira?" with Delete both, Keep issue and Cancel. */
  confirmDeleteBox(a, p) {
    const plan = this.unfilePlan([a.id]);
    const parts = plan.map(({ hd, notes }) => ({
      where: hd.label.replace(/^Send to /, ""),
      records: notes.map((n) => linkLabel(filedLinks(n)[hd.name])),
      closes: !!hd.unfileCloses
    }));
    const records = parts.flatMap((x) => x.records);
    const where2 = [...new Set(parts.map((x) => x.where))].join(" and ");
    const words = unfileWords(parts);
    const both = h("button", {
      class: "btn sm danger-solid",
      disabled: !!p.deleting,
      onclick: () => void this.deleteWithRecords(a.id)
    }, icon("trash", 14), p.deleting ? "Deleting\u2026" : words.both);
    queueMicrotask(() => {
      if (!p.deleting) both.focus();
    });
    return h(
      "div",
      { class: "confirm-box", role: "alertdialog", "aria-label": "Delete note" },
      h(
        "div",
        { class: "confirm-text" },
        h("strong", {}, words.question),
        words.detail
      ),
      h(
        "div",
        { class: "actions" },
        both,
        h("button", {
          class: "btn sm ghost",
          disabled: !!p.deleting,
          onclick: () => {
            this.store.remove([a.id]);
            this.closePopover();
            this.toast(`Deleted the note. ${records.join(", ")} stays in ${where2}.`);
          }
        }, words.keep),
        h("span", { class: "spacer" }),
        h("button", { class: "btn sm ghost", disabled: !!p.deleting, onclick: () => {
          p.confirmDelete = false;
          this.renderPopover();
        } }, "Cancel")
      )
    );
  }
  /** Deletes the note's records, then the note. If a record can't be deleted, the note stays so nothing is lost. */
  async deleteWithRecords(id) {
    const p = this.pending;
    if (!p || p.editing !== id || p.deleting) return;
    p.deleting = true;
    this.renderPopover();
    const messages = [];
    let failed = false;
    for (const { hd, notes } of this.unfilePlan([id])) {
      try {
        const r = await hd.unfile(notes, { toMarkdown });
        if (r.message) messages.push(r.message);
        if (!r.ok || (r.results ?? []).some((x) => !x.ok)) failed = true;
      } catch (err) {
        failed = true;
        messages.push(`${hd.label.replace(/^Send to /, "")}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    if (this.pending === p) p.deleting = false;
    if (failed) {
      this.toast(`${messages.join(" ")} The note was kept.`, true);
      if (this.pending === p) this.renderPopover();
      return;
    }
    this.store.remove([id]);
    if (this.pending === p) this.closePopover();
    this.toast(messages.join(" ") || "Deleted.");
  }
  /** Every follow-up and reply, oldest first, scrolled to the newest. */
  threadBox(a) {
    const list2 = h(
      "div",
      { class: "thread", role: "log", "aria-label": "Conversation" },
      ...(a.thread ?? []).map((m) => h(
        "div",
        { class: `msg ${m.from}` },
        h("div", { class: "msg-who" }, m.from === "agent" ? icon("sparkle", 11) : null, m.from === "agent" ? agentWho(this.handlers, a) : "You"),
        h("div", { class: "msg-text" }, m.text)
      ))
    );
    requestAnimationFrame(() => {
      list2.scrollTop = list2.scrollHeight;
    });
    return list2;
  }
  /** "Add a follow-up" on a note sent to a destination that takes them (Claude Code). As many as wanted. */
  followUpBox(a, p) {
    const hd = this.handlers.find((x) => {
      var _a;
      return x.followUp && ((_a = a.sentTo) == null ? void 0 : _a.includes(x.name));
    });
    if (!hd) return null;
    const input = h("input", {
      type: "text",
      placeholder: a.status === "resolved" || a.status === "dismissed" ? "Not quite? Add a follow-up" : "Add a follow-up",
      "aria-label": "Follow-up",
      "data-field": "followup",
      value: p.followUp ?? "",
      onkeydown: (e) => {
        if (e.key === "Enter" && input.value.trim()) {
          e.preventDefault();
          void this.sendFollowUp(a, hd, input.value.trim());
        }
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          this.closePopover();
        }
      }
    });
    const go = h("button", { class: "btn sm primary", "data-action": "follow-up", disabled: !input.value.trim(), onclick: () => void this.sendFollowUp(a, hd, input.value.trim()) }, "Send");
    input.addEventListener("input", () => {
      p.followUp = input.value;
      go.disabled = !input.value.trim();
    });
    return h("div", { class: "ask-input followup" }, input, go);
  }
  async sendFollowUp(a, hd, text) {
    var _a;
    try {
      const u = await hd.followUp(a.id, text);
      if (((_a = this.pending) == null ? void 0 : _a.editing) === a.id) this.pending.followUp = void 0;
      this.applyUpdate(u);
      this.toast(`Follow-up sent to ${hd.label.replace(/^Send to /, "")}.`);
    } catch (err) {
      this.toast(err instanceof Error ? err.message : String(err), true);
    }
  }
  /** The agent's question, or its request to use a tool, with the controls to answer. */
  /** Says where a note is when its element isn't on this page, with a link there if it's another page. */
  elsewhere(a) {
    let url;
    try {
      url = new URL(a.page.url);
    } catch {
      return null;
    }
    if (url.origin !== location.origin && !this.linked.has(url.origin)) return null;
    const there = url.pathname + (a.page.hashRoute ?? "");
    return this.here(a) ? h("div", { class: "elsewhere" }, "Its element isn't showing on the page right now.") : h("div", { class: "elsewhere" }, "This note is on ", h("a", { href: location.origin + there, onclick: (e) => {
      e.preventDefault();
      this.goToNote(a);
    } }, there));
  }
  askBox(a, ask, p) {
    var _a, _b;
    const who = agentWho(this.handlers, a);
    const box = h(
      "div",
      { class: `ask-box ${ask.kind}`, role: "group", "aria-label": ask.kind === "permission" ? `${who} asks for permission` : `${who} asks` },
      h("div", { class: "reply-head" }, icon(ask.kind === "permission" ? "alert" : "sparkle", 12), ask.kind === "permission" ? `${who} needs your OK` : `${who} asks`),
      h("div", { class: "ask-text" }, ask.text),
      ask.detail ? h("pre", { class: "ask-detail" }, ask.detail) : null
    );
    if (ask.kind === "permission") {
      box.append(h(
        "div",
        { class: "ask-actions" },
        h("span", { class: "ask-hint" }, "Or answer in the terminal"),
        h("button", { class: "btn sm", "data-action": "deny", onclick: () => void this.answerAsk(a, { askId: ask.id, behavior: "deny" }) }, "Deny"),
        h("button", { class: "btn sm primary", "data-action": "allow", onclick: () => void this.answerAsk(a, { askId: ask.id, behavior: "allow" }) }, "Allow")
      ));
      return box;
    }
    if ((_a = ask.options) == null ? void 0 : _a.length) {
      box.append(h("div", { class: "ask-options" }, ...ask.options.map((o) => h("button", { class: "btn sm", "data-action": "pick", onclick: () => void this.answerAsk(a, { askId: ask.id, text: o }) }, o))));
    }
    const input = h("input", {
      type: "text",
      placeholder: ((_b = ask.options) == null ? void 0 : _b.length) ? "Or type an answer" : "Your answer",
      "aria-label": "Answer",
      "data-field": "ask-answer",
      value: p.answer ?? "",
      onkeydown: (e) => {
        if (e.key === "Enter" && input.value.trim()) {
          e.preventDefault();
          void this.answerAsk(a, { askId: ask.id, text: input.value.trim() });
        }
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          this.closePopover();
        }
      }
    });
    const reply = h("button", { class: "btn sm primary", "data-action": "answer", disabled: !input.value.trim(), onclick: () => void this.answerAsk(a, { askId: ask.id, text: input.value.trim() }) }, "Reply");
    input.addEventListener("input", () => {
      p.answer = input.value;
      reply.disabled = !input.value.trim();
    });
    box.append(h("div", { class: "ask-input" }, input, reply));
    return box;
  }
  async answerAsk(a, answer) {
    var _a, _b;
    const hd = this.handlers.find((x) => {
      var _a2;
      return x.answer && ((_a2 = a.sentTo) == null ? void 0 : _a2.includes(x.name));
    });
    if (!hd) {
      this.toast("This note can't be answered from here.", true);
      return;
    }
    try {
      await hd.answer(a.id, answer);
      if (((_a = this.pending) == null ? void 0 : _a.editing) === a.id) this.pending.answer = void 0;
      this.store.update(a.id, { ask: void 0 });
      const who = agentWho(this.handlers, a);
      this.toast(answer.behavior === "deny" ? `Denied. ${who} will try another way.` : answer.behavior === "allow" ? "Allowed." : `Answer sent to ${who === "The agent" ? "the agent" : who}.`);
    } catch (err) {
      this.toast(err instanceof Error ? err.message : String(err), true);
      (_b = hd.sync) == null ? void 0 : _b.call(hd, [a.id]).then((us) => us.forEach((u) => this.applyUpdate(u))).catch(() => {
      });
    }
  }
  /**
   * A teammate's note: what they wrote, where the issue stands, and a link to it. Pick or Release
   * when the host can; on trackers with the flow (a `stage`), the flow's buttons (teamFlowBox).
   */
  renderTeamCard(p, t) {
    var _a, _b, _c;
    const pop = this.ui.popover;
    const { title, sub } = describeTarget(p.target);
    const close2 = h("button", { class: "btn sm ghost", onclick: () => this.closePopover() }, "Close");
    const can = !!this.options.teamAction && !t.done && t.stage !== "done";
    const assignee = !!((_a = t.yours) == null ? void 0 : _a.assignee);
    const busy = this.teamBusy === t.key;
    const pickOrRelease = can && t.assignee === null ? this.teamButton(t, "pick", "Pick", `Assign ${t.key} to you. Its status stays; sending it to your coding agent starts it.`, true) : null;
    const who = t.assignee === null ? "Nobody has picked it yet" : assignee ? "Picked by you" : null;
    const mine = assignee && !t.done && t.stage !== "review" && t.stage !== "done";
    const agents = mine ? this.enabledHandlers().filter((hd) => hd.twoWay) : [];
    const sends = agents.map((hd) => h("button", {
      class: "btn sm primary",
      type: "button",
      "data-action": "team-send",
      "data-handler": hd.name,
      disabled: busy || this.available.get(hd.name) === false,
      title: `Send ${t.key} to ${hd.label.replace(/^Send to /, "")} to fix${t.stage === "todo" ? ", and move it to In Progress" : ""}. It becomes one of your notes.`,
      onclick: () => void this.sendTeamNote(t, hd)
    }, icon(handlerIcon(hd), 13), hd.label));
    const flow = this.teamFlowBox(t);
    const reopening = ((_b = this.teamReopen) == null ? void 0 : _b.key) === t.key;
    const primaryLink = !(t.assignee === null && can) && !sends.length && !flow;
    pop.append(
      h(
        "div",
        { class: "head" },
        h("span", { class: "kind team" }, icon(KIND_ICON[p.target.kind], 15)),
        h("div", { class: "titles" }, h("div", { class: "title" }, title), h("div", { class: "sub" }, sub)),
        h("div", { class: "status" }, h("i", { class: t.done || t.stage === "done" ? "s-resolved" : t.stage === "progress" ? "s-acknowledged" : "s-pending" }), t.status),
        this.quickCheck(t),
        this.noteMenu(p, void 0, t)
      ),
      h("div", { class: "team-comment" }, t.annotation.comment),
      h(
        "div",
        { class: "team-lines" },
        h("span", {}, h("b", {}, t.key), ((_c = t.yours) == null ? void 0 : _c.reporter) ? " \xB7 filed by you" : " \xB7 filed by your team"),
        ...who ? [h("span", { class: "team-who" }, who)] : [],
        ...t.lines.map((l) => h("span", {}, l))
      ),
      ...flow ? [flow] : [],
      ...reopening ? [] : [
        h(
          "div",
          { class: "actions" },
          h("span", { class: "spacer" }),
          close2,
          h("a", { class: `btn sm ${primaryLink ? "primary" : ""}`, href: t.url, target: "_blank", rel: "noopener noreferrer", "data-action": "open-issue" }, `Open ${t.key}`),
          pickOrRelease
        ),
        ...sends.length ? [h("div", { class: "actions team-send" }, h("span", { class: "spacer" }), ...sends)] : [],
        ...mine && !sends.length ? [h("p", { class: "team-hint", "data-hint": "no-agent" }, NO_AGENT)] : []
      ]
    );
    pop.hidden = false;
    this.positionPopover();
    if (p.menu) this.focusMenu();
    else (pop.querySelector("textarea.team-reason") ?? close2).focus();
  }
  /**
   * The ⋯ menu in a note card's header: Change status for a note filed as a ticket the team
   * works on (Jira, Azure DevOps), and Update / Remove screenshot for the user's own notes. A
   * sent note's screenshot changes on its record too, where the destination can do that.
   * Null when there's nothing in it.
   */
  noteMenu(p, a, t) {
    const status = !!t && !!this.options.teamStatuses && !!this.options.teamSetStatus;
    const shots = a ? screenshotsOf(a).length : 0;
    const retake = !!a && !!this.options.enrich;
    const remove = shots > 0;
    const flow = t ? this.flowItems(t, !a) : [];
    const del = !!a;
    if (!status && !retake && !remove && !flow.length && !del) return null;
    const m = p.menu;
    const button = h("button", {
      class: `btn icon sm more${m ? " on" : ""}`,
      type: "button",
      "data-action": "note-menu",
      "aria-label": "More actions",
      "aria-haspopup": "menu",
      "aria-expanded": String(!!m),
      title: "More actions",
      onclick: () => {
        p.menu = m ? void 0 : { view: "main" };
        this.renderPopover();
        if (!p.menu) button.focus();
      }
    }, icon("more", 16));
    const wrap = h("div", { class: "menu-wrap" }, button);
    if (!m) return wrap;
    const busy = !!m.busy || !!t && this.teamBusy === t.key;
    const item = (action, glyph, label, run, extra = {}) => h("button", {
      class: `mi${extra.danger ? " danger" : ""}${extra.on ? " on" : ""}`,
      type: "button",
      role: "menuitem",
      "data-action": action,
      disabled: busy || !!extra.disabled,
      onclick: run,
      ...extra.tip ? { title: extra.tip } : {}
    }, glyph, h("span", { class: "mi-label" }, label), extra.next ? icon("chevron", 13) : null);
    let menu;
    if (m.view === "main") {
      const taking = m.busy === "add-screenshot";
      const removing = m.busy === "remove-screenshot";
      const full = shots >= this.maxShots;
      const working = (act) => m.busy === `team-${act}`;
      menu = h(
        "div",
        { class: "note-menu", role: "menu", "aria-label": "Note actions" },
        ...flow.map((f) => item(
          `team-${f.act}`,
          working(f.act) ? h("span", { class: "spinner" }) : icon(f.icon, 14),
          working(f.act) ? TEAM_BUSY[f.act] : f.label,
          () => this.menuTeamAction(p, t, f.act),
          { tip: f.tip, on: working(f.act), danger: f.act === "reopen" }
        )),
        flow.length && (status || retake || remove) ? h("div", { class: "mi-sep", role: "separator" }) : null,
        status ? item("change-status", icon("tracker", 14), `Change status of ${t.key}`, () => this.openStatusMenu(p, t), { next: true }) : null,
        retake ? item(
          "new-screenshot",
          taking ? h("span", { class: "spinner" }) : icon("camera", 14),
          taking ? "Taking a screenshot\u2026" : full ? `New screenshot (${this.maxShots} max)` : `New screenshot${shots ? ` (${shots + 1} of ${this.maxShots})` : ""}`,
          () => void this.reshoot(p, a, "add"),
          { disabled: full, tip: full ? `A note keeps ${this.maxShots} screenshots at most. Remove them to start again.` : "Take a screenshot of the page as it is now and add it to the note" }
        ) : null,
        remove ? item(
          "remove-screenshot",
          removing ? h("span", { class: "spinner" }) : icon("trash", 14),
          removing ? "Removing\u2026" : shots > 1 ? `Remove ${shots} screenshots` : "Remove screenshot",
          () => void this.reshoot(p, a, "remove"),
          { danger: true }
        ) : null,
        retake || remove ? this.reshootNote(a) : null,
        del ? h("div", { class: "mi-sep", role: "separator" }) : null,
        del ? item("delete-note", icon("trash", 14), "Delete note", () => {
          p.menu = void 0;
          this.deleteNote(a);
        }, { danger: true }) : null
      );
    } else {
      const list2 = m.list;
      menu = h(
        "div",
        { class: "note-menu", role: "menu", "aria-label": `Status of ${t.key}` },
        h("button", {
          class: "mi back",
          type: "button",
          role: "menuitem",
          "data-action": "menu-back",
          disabled: busy,
          onclick: () => {
            p.menu = { view: "main" };
            this.renderPopover();
          }
        }, icon("back", 13), h("span", { class: "mi-label" }, `Status of ${t.key}`)),
        !list2 ? h("div", { class: "mi-note", role: "status" }, h("span", { class: "spinner" }), `Asking ${t.source === "azure-devops" ? "Azure DevOps" : "Jira"}\u2026`) : !list2.ok ? h("div", { class: "mi-note err", role: "alert" }, list2.message) : h(
          "div",
          { class: "mi-group" },
          h("div", { class: "mi-note" }, "Now: ", h("b", {}, list2.current || t.status)),
          ...list2.options.length ? byStage(list2.options).map((o) => item(
            "set-status",
            m.busy === o.id ? h("span", { class: "spinner" }) : h("i", { class: `dot st-${o.stage ?? "other"}` }),
            o.name,
            () => void this.setTicketStatus(p, t, o.id, o.name),
            { on: m.busy === o.id }
          )) : [h("div", { class: "mi-note" }, `${t.key}'s workflow has no other status to move to from here.`)]
        )
      );
    }
    menu.addEventListener("keydown", (e) => {
      var _a, _b, _c;
      const items = [...menu.querySelectorAll('[role="menuitem"]:not(:disabled)')];
      const at = items.indexOf(this.shadow.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        (_a = items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]) == null ? void 0 : _a.focus();
      } else if (e.key === "Escape" || e.key === "ArrowLeft" && m.view === "status") {
        e.preventDefault();
        e.stopPropagation();
        if (m.busy) return;
        p.menu = e.key === "Escape" ? void 0 : { view: "main" };
        this.renderPopover();
        if (!p.menu) (_b = this.ui.popover.querySelector('[data-action="note-menu"]')) == null ? void 0 : _b.focus();
      } else if (e.key === "ArrowRight" && ((_c = this.shadow.activeElement) == null ? void 0 : _c.dataset.action) === "change-status") {
        e.preventDefault();
        this.openStatusMenu(p, t);
      }
    });
    wrap.append(menu);
    queueMicrotask(() => {
      const pop = this.ui.popover;
      const away = (e) => {
        var _a;
        if (!wrap.isConnected) {
          pop.removeEventListener("pointerdown", away, true);
          return;
        }
        if (wrap.contains(e.target) || ((_a = p.menu) == null ? void 0 : _a.busy)) return;
        pop.removeEventListener("pointerdown", away, true);
        p.menu = void 0;
        menu.remove();
        button.classList.remove("on");
        button.setAttribute("aria-expanded", "false");
      };
      pop.addEventListener("pointerdown", away, true);
    });
    return wrap;
  }
  /**
   * The tester/developer flow's moves for a ticket, as menu items: the assignee marks it deployed
   * (or releases it, on its team card); the reporter says whether it's fixed. None when it's done.
   */
  flowItems(t, card) {
    var _a, _b, _c, _d;
    if (!this.options.teamAction || t.done || t.stage === "done") return [];
    const assignee = !!((_a = t.yours) == null ? void 0 : _a.assignee);
    const reporter = !!((_b = t.yours) == null ? void 0 : _b.reporter);
    const review = t.stage === "review";
    const out = [];
    if (assignee && t.stage && !review) {
      out.push({ act: "review", label: "Mark deployed", icon: "send", tip: `The fix is on ${this.envName()}: move ${t.key} to review, so ${((_c = t.reporter) == null ? void 0 : _c.name) ?? "its reporter"} can check it.` });
    }
    if (reporter && t.stage) {
      if (review) {
        out.push({ act: "resolve", label: "Fixed", icon: "check", tip: `It works now: close ${t.key}.` });
        out.push({ act: "reopen", label: "Not fixed\u2026", icon: "alert", tip: `Send ${t.key} back to ${((_d = t.assignee) == null ? void 0 : _d.name) ?? "its assignee"} with what's still wrong.` });
      } else {
        out.push({ act: "resolve", label: "Resolve", icon: "check", tip: `It's fixed already: close ${t.key} without waiting for review.` });
      }
    }
    if (card && assignee && !review) out.push({ act: "release", label: "Release", icon: "unlink", tip: `Unassign ${t.key} so anyone on the team can pick it.` });
    return out;
  }
  /** A flow move from the ⋯ menu: it stays open, working, until the tracker answers. Not fixed asks why on the card. */
  menuTeamAction(p, t, act) {
    if (act === "reopen") {
      p.menu = void 0;
      this.askWhyNotFixed(t);
      return;
    }
    if (!p.menu || p.menu.busy || this.teamBusy) return;
    p.menu.busy = `team-${act}`;
    void this.runTeamAction(t, act).finally(() => {
      if (this.pending === p) {
        p.menu = void 0;
        this.render();
      }
    });
  }
  /**
   * The check beside ⋯: one click to move the ticket on. Empty while it's being fixed, half filled
   * once it's deployed (in review), filled when done. The assignee's click marks it deployed; the
   * reporter's resolves it. Someone who is both marks it deployed first, then resolved.
   */
  quickCheck(t) {
    var _a, _b, _c, _d, _e, _f, _g;
    if (!this.options.teamAction || !t.stage || !((_a = t.yours) == null ? void 0 : _a.assignee) && !((_b = t.yours) == null ? void 0 : _b.reporter)) return null;
    const done2 = t.done || t.stage === "done";
    const review = t.stage === "review";
    const act = done2 ? null : ((_c = t.yours) == null ? void 0 : _c.assignee) && !review ? "review" : ((_d = t.yours) == null ? void 0 : _d.reporter) ? "resolve" : null;
    const busy = this.teamBusy === t.key;
    const fill = done2 ? "full" : review ? "half" : "empty";
    const label = done2 ? `${t.key} is done` : act === "review" ? `Mark deployed: move ${t.key} to review${((_e = t.yours) == null ? void 0 : _e.reporter) ? ", then check it here" : `, so ${((_f = t.reporter) == null ? void 0 : _f.name) ?? "its reporter"} can check it`}` : act === "resolve" ? review ? `Mark resolved: the fix works, move ${t.key} to Done` : `Mark resolved: it's fixed already, move ${t.key} to Done without review` : `${t.key} is deployed. Waiting for ${((_g = t.reporter) == null ? void 0 : _g.name) ?? "its reporter"} to check it`;
    return h("button", {
      class: `btn icon sm quick-check ${fill}`,
      type: "button",
      "data-action": "quick-check",
      "data-fill": fill,
      "aria-label": label,
      title: label,
      disabled: !act || !!this.teamBusy,
      onclick: () => {
        if (act) void this.runTeamAction(t, act);
      }
    }, busy ? h("span", { class: "spinner" }) : h("span", { class: "qc" }, icon("check", 11)));
  }
  /** Under the screenshot items: where else the change goes, or that it stays in this browser. */
  reshootNote(a) {
    if (isUnsent(a)) return null;
    const records = this.reshooters(a).map((x) => linkLabel(x.url));
    const other = Object.entries(filedLinks(a)).filter(([name]) => !this.reshooters(a).some((x) => x.hd.name === name)).map(([, url]) => linkLabel(url));
    const text = records.length ? `${records.join(" and ")} ${records.length > 1 ? "get" : "gets"} the change too.${other.length ? ` ${other.join(" and ")} keeps what it has.` : ""}` : other.length ? `${other.join(" and ")} keeps the screenshots it has: only this note changes.` : null;
    return text ? h("div", { class: "mi-note small" }, text) : null;
  }
  /** Focuses the open menu's working item, else its first. */
  focusMenu() {
    var _a;
    const menu = this.ui.popover.querySelector(".note-menu");
    if (!menu || menu.contains(this.shadow.activeElement)) return;
    (_a = menu.querySelector(".mi.on") ?? menu.querySelector('[role="menuitem"]:not(:disabled)')) == null ? void 0 : _a.focus();
  }
  /** Change status: shows the ticket's statuses, asked of the tracker now. */
  openStatusMenu(p, t) {
    p.menu = { view: "status" };
    this.renderPopover();
    const ask = this.options.teamStatuses(t).catch((err) => ({ ok: false, message: err instanceof Error ? err.message : String(err) }));
    void ask.then((list2) => {
      var _a;
      if (this.pending !== p || ((_a = p.menu) == null ? void 0 : _a.view) !== "status" || p.menu.list) return;
      p.menu.list = list2;
      this.renderPopover();
    });
  }
  async setTicketStatus(p, t, to, name) {
    if (!p.menu || p.menu.busy) return;
    p.menu.busy = to;
    this.renderPopover();
    let r;
    try {
      r = await this.options.teamSetStatus(t, to);
    } catch (err) {
      r = { ok: false, message: err instanceof Error ? err.message : String(err) };
    }
    if (this.pending === p) {
      if (r.ok) p.menu = void 0;
      else if (p.menu) p.menu.busy = void 0;
      this.render();
    }
    this.toast(r.message || (r.ok ? `${t.key} is ${name} now.` : `Couldn't move ${t.key}.`), !r.ok);
  }
  /** Destinations that can swap the screenshot on what a note was filed as, when the note is alone there. */
  reshooters(a) {
    if (a.flow) return [];
    const links = filedLinks(a);
    return this.handlers.filter((hd) => hd.reshoot && links[hd.name]).filter((hd) => !this.store.all().some((o) => o.id !== a.id && filedLinks(o)[hd.name] === links[hd.name])).map((hd) => ({ hd, url: links[hd.name] }));
  }
  /**
   * New screenshot takes one of the note's element as the page is now and adds it (5 at most);
   * Remove drops them all. A sent note's records get the change too, where the destination can make it.
   */
  async reshoot(p, a, how) {
    if (!p.menu || p.menu.busy) return;
    if (how === "add" && screenshotsOf(a).length >= this.maxShots) return;
    p.menu.busy = `${how}-screenshot`;
    this.renderPopover();
    let shot;
    if (how === "add") {
      const fresh = await this.enrichNew(p, a);
      if (!fresh.screenshot || fresh.screenshot === a.screenshot) {
        if (this.pending === p && p.menu) {
          p.menu.busy = void 0;
          this.renderPopover();
        }
        this.toast("Couldn't take a new screenshot of this page.", true);
        return;
      }
      shot = fresh.screenshot;
    }
    const now = this.store.get(a.id) ?? a;
    const change = how === "remove" ? { screenshot: void 0, moreScreenshots: void 0 } : now.screenshot ? { screenshot: now.screenshot, moreScreenshots: [...now.moreScreenshots ?? [], shot] } : { screenshot: shot, moreScreenshots: now.moreScreenshots };
    const next = { ...now, ...change };
    const targets = this.reshooters(now);
    const done2 = [];
    const errors = [];
    for (const { hd, url } of targets) {
      try {
        const r = await hd.reshoot(next, { toMarkdown });
        if (r.ok) done2.push(linkLabel(url));
        else errors.push(r.message ?? `Couldn't change the screenshot on ${linkLabel(url)}.`);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : String(err));
      }
    }
    this.store.update(a.id, change);
    if (this.pending === p) {
      p.menu = void 0;
      this.render();
    }
    const count = screenshotsOf(now).length;
    const what = how === "add" ? "Added a screenshot" : count > 1 ? `Removed ${count} screenshots` : "Removed the screenshot";
    const where2 = done2.length ? ` here and ${how === "add" ? "to" : "from"} ${done2.join(" and ")}` : "";
    if (errors.length) this.toast(`${what}${where2 || " on the note"}. ${errors.join(" ")}`, true);
    else this.toast(`${what}${where2}.`);
  }
  teamButton(t, act, label, tip, primary = false) {
    return h("button", {
      class: `btn sm${primary ? " primary" : ""}`,
      type: "button",
      "data-action": `team-${act}`,
      disabled: !!this.teamBusy,
      title: tip,
      onclick: () => act === "reopen" ? this.askWhyNotFixed(t) : void this.runTeamAction(t, act)
    }, this.teamBusy === t.key && this.teamBusyAct === act ? TEAM_BUSY[act] : label);
  }
  /**
   * The tester/developer flow for a ticket, on its team card or on the user's own note filed as it
   * (a tester's note, or a developer's picked copy): the assignee marks it deployed, and the
   * reporter says whether it's fixed, with a reason when it isn't. Null when there's nothing to do.
   */
  teamFlowBox(t) {
    var _a, _b, _c;
    if (!this.options.teamAction || t.done || !t.stage || t.stage === "done") return null;
    const reporter = !!((_a = t.yours) == null ? void 0 : _a.reporter);
    const review = t.stage === "review";
    const reopen = ((_b = this.teamReopen) == null ? void 0 : _b.key) === t.key ? this.teamReopen : null;
    if (reopen && reporter) {
      const reason = h("textarea", {
        class: "team-reason",
        rows: 3,
        placeholder: "What is still wrong?",
        "aria-label": `Why ${t.key} isn't fixed`,
        oninput: (e) => {
          reopen.text = e.target.value;
        }
      });
      reason.value = reopen.text;
      const working = !!this.teamBusy || !!reopen.capturing;
      const shot = this.options.enrich ? h(
        "label",
        { class: "team-shot" },
        h("input", {
          type: "checkbox",
          checked: reopen.shot,
          disabled: working,
          "data-field": "reopen-shot",
          onchange: (e) => {
            reopen.shot = e.target.checked;
          }
        }),
        `Add a screenshot of the page now`
      ) : null;
      return h(
        "div",
        { class: "team-flow", "data-key": t.key },
        reason,
        shot,
        h(
          "div",
          { class: "actions" },
          h("span", { class: "spacer" }),
          h("button", { class: "btn sm ghost", type: "button", disabled: working, onclick: () => {
            this.teamReopen = null;
            this.render();
          } }, "Cancel"),
          h("button", {
            class: "btn sm primary",
            type: "button",
            "data-action": "team-reopen-send",
            disabled: working,
            onclick: () => {
              if (!reopen.text.trim()) {
                reason.focus();
                return;
              }
              void this.sendBack(t, reopen);
            }
          }, reopen.capturing ? "Taking a screenshot\u2026" : this.teamBusy === t.key ? TEAM_BUSY.reopen : "Send back")
        )
      );
    }
    const hint = review ? reporter ? `${t.key} is deployed: check the fix here, then say if it's fixed from the \u22EF menu.` : `${t.key} is deployed. Waiting for ${((_c = t.reporter) == null ? void 0 : _c.name) ?? "its reporter"} to check it.` : null;
    if (!hint) return null;
    return h("div", { class: "team-flow", "data-key": t.key }, h("p", { class: "team-hint", "data-hint": "review" }, hint));
  }
  /** The ticket the user's own note was filed as, or picked from, when the tracker lists it. */
  teamFor(a) {
    return this.team.find((t) => t.annotation.id === a.id);
  }
  /** "staging", or "the site", for the Mark deployed tip. */
  envName() {
    return this.options.badge ?? "the site";
  }
  /** The reporter says it isn't fixed: the card asks why before sending it back. */
  askWhyNotFixed(t) {
    this.teamReopen = { key: t.key, text: "", shot: !!this.options.enrich };
    this.render();
  }
  /**
   * Sends a teammate's issue the user picked to a coding agent. It's copied in as the user's own
   * note (same ID, so its team pin gives way to a numbered one), linked to the issue so it isn't
   * filed again, and marked picked so deleting the copy never deletes the teammate's issue.
   */
  async sendTeamNote(t, hd) {
    if (!this.store.get(t.annotation.id)) {
      const { ask: _ask, reply: _reply, thread: _thread, ...base } = t.annotation;
      this.store.add({
        ...base,
        status: "draft",
        sentTo: [],
        extensions: {
          ...base.extensions,
          links: { ...t.source ? { [t.source]: t.url } : {} },
          picked: t.key,
          ...t.source ? { pickedFrom: t.source } : {}
        }
      });
    }
    const note = this.store.get(t.annotation.id);
    if (t.stage === "todo" && this.options.teamAction) {
      void this.options.teamAction(t, "start").then((r) => {
        if (!r.ok) this.toast(r.message, true);
      }).catch(() => {
      });
    }
    this.openPopover({ target: note.target, anchor: this.anchorFor(note), editing: note.id });
    await this.sendWith(hd, [note.id]);
  }
  /** Not fixed: takes the screenshot of the page now when it's ticked, then sends the reason and it. */
  async sendBack(t, reopen) {
    var _a;
    if (this.teamBusy || reopen.capturing) return;
    let screenshot;
    const p = this.pending;
    if (reopen.shot && p && this.options.enrich) {
      reopen.capturing = true;
      this.render();
      try {
        const base = (p.editing ? this.store.get(p.editing) : void 0) ?? t.annotation;
        screenshot = (_a = (await this.enrichNew(p, { ...base, comment: `Not fixed: ${reopen.text.trim()}` })).screenshot) == null ? void 0 : _a.dataUrl;
      } finally {
        reopen.capturing = false;
      }
      if (!screenshot) this.toast("Couldn't take a screenshot: sending the reason without it.", true);
    }
    await this.runTeamAction(t, "reopen", { reason: reopen.text, ...screenshot ? { screenshot } : {} });
  }
  async runTeamAction(t, act, opts) {
    if (!this.options.teamAction || this.teamBusy) return;
    this.teamBusy = t.key;
    this.teamBusyAct = act;
    this.render();
    try {
      const r = await this.options.teamAction(t, act, opts);
      if (r.ok && act === "reopen") this.teamReopen = null;
      this.toast(r.message, !r.ok);
    } catch (err) {
      this.toast(err instanceof Error ? err.message : String(err), true);
    } finally {
      this.teamBusy = null;
      this.teamBusyAct = null;
      this.render();
    }
  }
  positionPopover() {
    var _a, _b;
    const p = this.pending;
    if (!p) return;
    const pop = this.ui.popover;
    const words = (_a = this.textRangeOf(p.team ? `t:${p.team.annotation.id}` : p.editing ?? "", p.target, p.anchor)) == null ? void 0 : _a.getBoundingClientRect();
    const r = words ?? (((_b = p.anchor) == null ? void 0 : _b.isConnected) ? p.anchor.getBoundingClientRect() : p.target.kind === "area" ? p.target.rect : null);
    const w = pop.offsetWidth || 300, ht = pop.offsetHeight || 180;
    if (p.docked) {
      const gap = this.settings.position === `${p.docked}-right` ? 72 : 16;
      pop.classList.remove("above");
      pop.classList.add("centered", "docked");
      place(pop, Math.max(8, innerWidth - w - 16), p.docked === "top" ? gap : Math.max(8, innerHeight - ht - gap));
      return;
    }
    pop.classList.remove("docked");
    let x = innerWidth / 2 - w / 2, y = innerHeight / 2 - ht / 2;
    let above = false;
    let detached = !r;
    const dock = this.ui.dock.getBoundingClientRect();
    const dockAtTop = this.settings.position.startsWith("top");
    const floor = dockAtTop || !dock.height ? innerHeight - 8 : dock.top - 8;
    const ceiling = dockAtTop && dock.height ? dock.bottom + 8 : 8;
    if (r) {
      x = Math.min(Math.max(8, r.x), innerWidth - w - 8);
      const below = r.y + r.height + 12;
      above = below + ht > floor && r.y - ht - 12 >= ceiling;
      y = above ? r.y - ht - 12 : Math.max(ceiling, Math.min(below, floor - ht));
      detached = !above && y !== below;
      const tail = Math.min(Math.max(r.x + Math.min(r.width / 2, 28) - x, 18), w - 18);
      pop.style.setProperty("--tail-x", `${Math.round(tail)}px`);
    }
    pop.classList.toggle("above", above);
    pop.classList.toggle("centered", detached);
    place(pop, x, y);
  }
  // ---- Pins ----
  anchorFor(a) {
    if (!this.belongsHere(a)) return null;
    const cached = this.anchors.get(a.id);
    if (cached == null ? void 0 : cached.isConnected) return cached;
    const info = primaryInfo(a.target);
    const el = info ? relocate(info) : null;
    this.anchors.set(a.id, el);
    return el;
  }
  /**
   * Whether an element's box is on screen, inside the viewport and every box that clips it
   * (an overflow: auto panel, a modal). Its clipping boxes are found once and kept.
   */
  inView(el, r) {
    if (r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) return false;
    let clips = this.clippers.get(el);
    if (!clips) {
      clips = [];
      for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.overflowX !== "visible" || cs.overflowY !== "visible") clips.push(p);
        if (cs.position === "fixed") break;
      }
      this.clippers.set(el, clips);
    }
    for (const c of clips) {
      const b = c.getBoundingClientRect();
      if (r.bottom <= b.top || r.top >= b.bottom || r.right <= b.left || r.left >= b.right) return false;
    }
    return true;
  }
  /** Imported notes' sites count as linked: their notes show on the same paths here. True when one was added. */
  linkImported() {
    var _a;
    let added = false;
    for (const a of this.store.all()) {
      if (!((_a = a.extensions) == null ? void 0 : _a.imported)) continue;
      const o = noteOrigin(a);
      if (o && o !== location.origin && !this.linked.has(o)) {
        this.linked.add(o);
        added = true;
      }
    }
    return added;
  }
  /** Whether one of the user's notes was made on this page, here or on a linked site. */
  here(a) {
    return onThisPage(a, this.linked);
  }
  /** A note made on a linked site (staging's, shown on localhost). */
  fromLinked(a) {
    const o = noteOrigin(a);
    return o !== location.origin && this.linked.has(o);
  }
  /** A teammate's note (already filtered to this page in teamHere), or one of the user's made on this page. */
  belongsHere(a) {
    return this.team.some((t) => t.annotation.id === a.id) || this.here(a);
  }
  /** All the elements of a note on several elements; empty for any other note. */
  elementsFor(a) {
    const t = a.target;
    if (t.kind !== "element" || t.elements.length < 2 || !this.belongsHere(a)) return [];
    const cached = this.targetEls.get(a.id);
    if ((cached == null ? void 0 : cached.length) && cached.every((el) => el.isConnected)) return cached;
    const els = t.elements.map((info) => relocate(info)).filter((el) => !!el);
    this.targetEls.set(a.id, els);
    return els;
  }
  /** The elements the open popover is about, when there are several. */
  pendingElements() {
    var _a;
    const p = this.pending;
    if (!p) return [];
    if (p.els) return p.els.length > 1 ? p.els : [];
    const a = ((_a = p.team) == null ? void 0 : _a.annotation) ?? (p.editing ? this.store.get(p.editing) : void 0);
    return a ? this.elementsFor(a) : [];
  }
  /**
   * Places a pin per note. Runs often (scroll, page changes, every 500 ms), so pins are
   * updated in place, never recreated: a click needs the same element under the press
   * and the release, and :hover is lost when the element is replaced. The pin under the
   * cursor also holds still, so a page whose element changes size on hover can't make it
   * jump away (the pin covers the element, which loses :hover, shrinks, moves the pin…).
   */
  renderPins() {
    var _a, _b;
    const seen = /* @__PURE__ */ new Set();
    const hold = (id) => ({
      onpointerenter: () => {
        this.heldPin = id;
        this.focusPin = id;
        this.positionFocus();
      },
      onpointerleave: () => {
        if (this.heldPin === id) this.heldPin = null;
        if (this.focusPin === id) {
          this.focusPin = null;
          this.positionFocus();
        }
      }
    });
    const items = [
      ...this.store.all().map((a, i) => {
        var _a2, _b2;
        const [link] = Object.values(filedLinks(a));
        return {
          // A flow's steps are numbered within the flow.
          id: a.id,
          a,
          who: void 0,
          text: String(a.flow ? a.flow.step : i + 1),
          label: a.flow ? `Step ${a.flow.step}: ${a.comment}` : `Note ${i + 1}: ${a.comment}`,
          title: this.fromLinked(a) ? `${a.comment}
Made on ${new URL(a.page.url).host}` : a.comment,
          link,
          cls: `pin ${pinState(a)}${link ? " filed" : ""}${a.flow ? " step" : ""}${this.fromLinked(a) ? " linked" : ""}${((_a2 = this.teamFor(a)) == null ? void 0 : _a2.stage) === "review" ? ` review${((_b2 = this.teamFor(a).yours) == null ? void 0 : _b2.reporter) ? " check" : ""}` : ""}`,
          open: () => {
            const note = this.store.get(a.id);
            if (note) this.openPopover({ target: note.target, anchor: this.anchorFor(note), editing: note.id });
          }
        };
      }),
      ...this.teamHere().map((t) => {
        var _a2, _b2, _c;
        const state = teamState(t);
        const review = !t.done && t.stage === "review";
        const who = review ? ((_a2 = t.yours) == null ? void 0 : _a2.reporter) ? "deployed, check it" : "deployed, in review" : state === "mine" ? "picked by you" : state === "taken" ? `picked by ${t.assignee.name}` : state === "free" ? "free to pick" : "";
        return {
          // The assignee's initials sit in the pin, so who has it shows without opening it.
          id: `t:${t.annotation.id}`,
          a: t.annotation,
          who: state === "taken" || state === "mine" ? initials(((_b2 = t.assignee) == null ? void 0 : _b2.name) ?? "") || void 0 : void 0,
          text: t.key.split("-").pop() ?? t.key,
          label: `${t.key} (${t.status}${who ? `, ${who}` : ""}): ${t.annotation.comment}`,
          title: `${t.key} \xB7 ${t.status}${who ? ` \xB7 ${who}` : ""}
${t.annotation.comment}`,
          link: void 0,
          cls: `pin team${state ? ` ${state}` : ""}${review ? ` review${((_c = t.yours) == null ? void 0 : _c.reporter) ? " check" : ""}` : ""}`,
          open: () => this.openPopover({ target: t.annotation.target, anchor: this.anchorFor(t.annotation), team: t })
        };
      })
    ];
    const spots = [];
    for (const item of items) {
      const { a } = item;
      const el = this.anchorFor(a);
      if (!el) continue;
      const words = (_a = this.textRangeOf(item.id, a.target, el)) == null ? void 0 : _a.getClientRects()[0];
      const r = words && words.width > 0 ? words : el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      seen.add(item.id);
      let entry = this.pinEls.get(item.id);
      if (!entry) {
        const pin2 = h("button", { "data-id": item.id, ...hold(item.id) });
        entry = { pin: pin2, tag: null, x: NaN, y: NaN, open: item.open, a };
        pin2.addEventListener("click", () => {
          var _a2;
          return (_a2 = this.pinEls.get(item.id)) == null ? void 0 : _a2.open();
        });
        this.pinEls.set(item.id, entry);
        this.ui.pins.append(pin2);
      }
      entry.open = item.open;
      entry.a = a;
      const { pin } = entry;
      const link = item.link;
      setIfChanged(pin, "className", item.cls);
      setIfChanged(pin, "title", item.title);
      setIfChanged(pin, "textContent", item.text);
      if (item.who) {
        if (pin.dataset.who !== item.who) pin.dataset.who = item.who;
      } else if (pin.dataset.who !== void 0) delete pin.dataset.who;
      if (pin.getAttribute("aria-label") !== item.label) pin.setAttribute("aria-label", item.label);
      if (link) {
        entry.tag ??= h("a", { class: "pin-key", target: "_blank", rel: "noopener noreferrer", ...hold(item.id) });
        if (!entry.tag.isConnected) this.ui.pins.append(entry.tag);
        setIfChanged(entry.tag, "href", link);
        setIfChanged(entry.tag, "textContent", linkLabel(link));
        setIfChanged(entry.tag, "title", `Open ${linkLabel(link)}`);
      } else if (entry.tag) {
        entry.tag.remove();
        entry.tag = null;
      }
      if (!this.inView(el, r)) {
        pin.hidden = true;
        if (entry.tag) entry.tag.hidden = true;
        continue;
      }
      spots.push({ id: item.id, entry, x: Math.min(r.right - 12, innerWidth - 26), y: r.top - 12, asking: !!a.ask });
    }
    const groups = [];
    for (const s of spots) {
      const g = groups.find((x) => Math.abs(x[0].x - s.x) <= 14 && Math.abs(x[0].y - s.y) <= 14);
      if (g) g.push(s);
      else groups.push([s]);
    }
    const clusters = /* @__PURE__ */ new Set();
    for (const g of groups) {
      const { x, y } = g[0];
      const key = g[0].id;
      const expanded = g.length > 1 && !!this.openGroup && g.some((s) => s.id === this.openGroup);
      if (g.length > 1 && !expanded) {
        for (const s of g) {
          s.entry.pin.hidden = true;
          if (s.entry.tag) s.entry.tag.hidden = true;
        }
        clusters.add(key);
        let c = this.clusterEls.get(key);
        if (!c) {
          c = h("button", {
            "data-cluster": key,
            onpointerenter: () => {
              this.focusPin = key;
              this.positionFocus();
            },
            onpointerleave: () => {
              if (this.focusPin === key) {
                this.focusPin = null;
                this.positionFocus();
              }
            }
          });
          c.addEventListener("click", (e) => {
            e.stopPropagation();
            this.openGroup = key;
            this.renderPins();
          });
          this.clusterEls.set(key, c);
          this.ui.pins.append(c);
        }
        c.hidden = false;
        setIfChanged(c, "className", `pin cluster${g.some((s) => s.asking) ? " asking" : ""}`);
        setIfChanged(c, "textContent", String(g.length));
        const label = `${g.length} notes on this element. Click to show them.`;
        setIfChanged(c, "title", label);
        if (c.getAttribute("aria-label") !== label) c.setAttribute("aria-label", label);
        c.setAttribute("aria-expanded", "false");
        place(c, x, y);
        continue;
      }
      const up = y + g.length * 28 > innerHeight - 8;
      g.forEach((s, i) => {
        const { entry } = s;
        entry.pin.hidden = false;
        if (entry.tag) entry.tag.hidden = false;
        entry.pin.classList.toggle("grouped", g.length > 1);
        if (this.heldPin === s.id) return;
        const px = x, py = g.length > 1 ? y + (up ? -i : i) * 28 : s.y;
        const sx = g.length > 1 ? px : s.x;
        if (sx !== entry.x || py !== entry.y || entry.tag && !entry.tag.style.translate) {
          entry.x = sx;
          entry.y = py;
          place(entry.pin, sx, py);
          if (entry.tag) place(entry.tag, Math.min(sx + 26, innerWidth - 90), py + 2);
        }
      });
    }
    for (const [key, c] of this.clusterEls) {
      if (clusters.has(key)) continue;
      c.remove();
      this.clusterEls.delete(key);
    }
    if (this.openGroup && !groups.some((g) => g.length > 1 && g.some((s) => s.id === this.openGroup))) this.openGroup = null;
    for (const [id, e] of this.pinEls) {
      if (seen.has(id)) continue;
      e.pin.remove();
      (_b = e.tag) == null ? void 0 : _b.remove();
      this.pinEls.delete(id);
      if (this.focusPin === id) {
        this.focusPin = null;
        this.positionFocus();
      }
      if (this.heldPin === id) this.heldPin = null;
    }
  }
  /** Outlines what the hovered pin is about: its words for a text note, else its element. */
  positionFocus() {
    var _a;
    const box = this.ui.focus;
    const entry = this.focusPin ? this.pinEls.get(this.focusPin) : void 0;
    const el = entry ? this.anchorFor(entry.a) : null;
    const rects = [];
    if (entry && el) {
      const many = this.elementsFor(entry.a);
      if (many.length) rects.push(...many.map((e) => e.getBoundingClientRect()));
      else rects.push(((_a = this.textRangeOf(this.focusPin, entry.a.target, el)) == null ? void 0 : _a.getBoundingClientRect()) ?? el.getBoundingClientRect());
    }
    const shown = rects.filter((r) => r.width > 0 || r.height > 0);
    box.hidden = shown.length === 0;
    while (box.children.length > shown.length) box.lastElementChild.remove();
    while (box.children.length < shown.length) box.append(h("div", { class: "focus" }));
    shown.forEach((r, i) => place(box.children[i], r.x - 4, r.y - 4, r.width + 8, r.height + 8));
  }
  renderSelection() {
    clear(this.ui.selected);
    for (const el of this.selection.length ? this.selection : this.pendingElements()) {
      if (!el.isConnected) continue;
      const r = el.getBoundingClientRect();
      const box = h("div", { class: "selected" });
      place(box, r.x, r.y, r.width, r.height);
      this.ui.selected.append(box);
    }
    const chip = this.ui.chip;
    clear(chip);
    chip.hidden = this.selection.length === 0 || !!this.pending;
    if (!chip.hidden) {
      chip.append(
        icon("layers", 15),
        h("span", {}, h("b", {}, `${this.selection.length} selected`), " \xB7 Shift-click more or press Enter"),
        h("button", { class: "btn sm primary", onclick: () => void this.annotateElements(this.selection, this.selection[this.selection.length - 1] ?? null) }, "Comment"),
        h("button", { class: "btn icon sm ghost", "aria-label": "Clear selection", onclick: () => {
          this.selection = [];
          this.render();
        } }, icon("x", 14))
      );
    }
  }
  /** Re-positions everything that follows page elements, at most once per frame. */
  schedule() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.renderPins();
      this.renderMarks();
      this.renderSelection();
      this.positionHover();
      this.positionPopover();
      this.positionAsk();
      this.positionFocus();
      this.renderAskAlert();
    });
  }
  // ---- Handlers ----
  enabledHandlers() {
    return this.handlers.filter((hd) => {
      var _a;
      return ((_a = this.options.alwaysOn) == null ? void 0 : _a.includes(hd.name)) || !this.settings.disabledHandlers.includes(hd.name);
    });
  }
  connectHandlers() {
    var _a;
    for (const hd of this.handlers) {
      if (!hd.twoWay) continue;
      const off = (_a = hd.onUpdate) == null ? void 0 : _a.call(hd, (u) => this.applyUpdate(u));
      if (off) this.cleanups.push(off);
      const ids = this.store.all().filter((a) => {
        var _a2;
        return ((_a2 = a.sentTo) == null ? void 0 : _a2.includes(hd.name)) && (a.status === "pending" || a.status === "acknowledged");
      }).map((a) => a.id);
      if (ids.length > 0 && hd.sync) {
        hd.sync(ids).then((updates) => updates.forEach((u) => this.applyUpdate(u))).catch(() => {
        });
      }
    }
  }
  applyUpdate(u) {
    this.store.update(u.id, {
      status: u.status,
      ...u.reply !== void 0 ? { reply: u.reply } : {},
      ...u.ask !== void 0 ? { ask: u.ask ?? void 0 } : {},
      ...u.thread ? { thread: u.thread } : {}
    });
  }
  refreshAvailability() {
    for (const hd of this.handlers) {
      if (!hd.available) continue;
      hd.available().then((v) => v, () => false).then((v) => {
        if (this.available.get(hd.name) !== v) {
          this.available.set(hd.name, v);
          this.render();
        }
      });
    }
  }
  applyResult(hd, r) {
    const current = this.store.get(r.id);
    if (!current || !r.ok) return;
    const next = applyResult(current, hd, r);
    if (next !== current) this.store.update(r.id, next);
  }
  /** Queues a send behind any send in progress through the same handler, so none is dropped. */
  sendWith(hd, ids) {
    const run = (this.sendQueue.get(hd.name) ?? Promise.resolve()).then(() => this.sendNow(hd, ids));
    this.sendQueue.set(hd.name, run);
    void run.finally(() => {
      if (this.sendQueue.get(hd.name) === run) this.sendQueue.delete(hd.name);
    });
    return run;
  }
  async sendNow(hd, ids) {
    const drafts = this.store.all().filter((a) => isUnsent(a, hd) && (!ids || ids.includes(a.id)));
    if (drafts.length === 0) return;
    this.sending.add(hd.name);
    this.render();
    try {
      const res = await hd.send(drafts, { toMarkdown, onResult: (r) => this.applyResult(hd, r) });
      if (res.results) {
        for (const r of res.results) this.applyResult(hd, r);
        const failed = res.results.filter((r) => !r.ok).length;
        if (res.ok) this.toast(res.message ?? `Sent ${drafts.length} note${drafts.length === 1 ? "" : "s"} via ${hd.label}.`);
        else this.toast(res.message ?? `${failed} of ${drafts.length} note${drafts.length === 1 ? "" : "s"} failed. They stay as drafts.`, true);
      } else if (res.ok) {
        for (const a of drafts) this.applyResult(hd, { id: a.id, ok: true });
        this.toast(res.message ?? `Sent ${drafts.length} note${drafts.length === 1 ? "" : "s"} via ${hd.label}.`);
      } else {
        this.toast(res.message ?? `${hd.label} failed.`, true);
      }
    } catch (err) {
      this.toast(`${hd.label} failed: ${err instanceof Error ? err.message : String(err)}`, true);
    } finally {
      this.sending.delete(hd.name);
      this.render();
    }
  }
  toast(message, error = false) {
    const t = this.ui.toast;
    clear(t);
    t.append(icon(error ? "alert" : "check", 14), h("span", {}, message));
    t.className = error ? "toast error" : "toast";
    t.hidden = true;
    void t.offsetWidth;
    t.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      t.hidden = true;
    }, error ? 5e3 : 3e3);
  }
  // ---- Bar and panels ----
  render() {
    this.root.dataset.theme = this.settings.theme;
    if (this.settings.color) this.root.style.setProperty("--mark", this.settings.color);
    else this.root.style.removeProperty("--mark");
    this.ui.dock.className = `dock ${this.settings.position}`;
    this.renderBar();
    this.renderPanel();
    this.renderPopover();
    this.renderPins();
    this.renderMarks();
    this.renderSelection();
    this.renderAskAlert();
  }
  /**
   * The agent's question or permission request shows on its note's pin, but the user may be on
   * another page, scrolled away, or looking at a state where the element is hidden. Then an alert
   * slides in at the right side, top or bottom (toward the pin when it's on this page), without taking the
   * keyboard or covering the page; it goes once the pin is in view, the note is opened, or it's dismissed.
   */
  renderAskAlert() {
    var _a;
    if (document.visibilityState === "hidden") return;
    const box = this.ui.alert;
    const waiting = [];
    for (const a2 of this.store.all()) {
      if (!a2.ask || this.shownAsks.has(a2.ask.id)) continue;
      const where3 = this.pinPlace(a2);
      if (((_a = this.pending) == null ? void 0 : _a.editing) === a2.id || where3 === "here") this.shownAsks.add(a2.ask.id);
      else waiting.push({ a: a2, where: where3 });
    }
    const first = waiting[0];
    const key = first ? [first.a.id, first.a.ask.id, first.where, waiting.length, this.settings.position].join("|") : "";
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    clear(box);
    box.hidden = !first;
    if (!first) return;
    const { a, where: where2 } = first;
    const ask = a.ask;
    const who = agentWho(this.handlers, a);
    const permission = ask.kind === "permission";
    const n = this.store.all().findIndex((x) => x.id === a.id) + 1;
    const side = where2 === "below" ? "bottom" : "top";
    box.className = `edge-alert glass ${side}${this.settings.position === `${side}-right` ? " near-dock" : ""}`;
    box.setAttribute("aria-label", permission ? `${who} needs your OK` : `${who} asks`);
    const place2 = where2 === "above" ? `Note ${n}, above` : where2 === "below" ? `Note ${n}, below` : `Note ${n}${this.notePath(a) ? ` on ${this.notePath(a)}` : ", not showing"}`;
    const open = h(
      "button",
      { class: `btn sm${permission ? "" : " primary"}`, "data-action": "show-ask", onclick: () => this.showAskNote(a, side) },
      permission ? "Show" : "Answer",
      where2 === "away" ? null : h("span", { class: `ea-arrow ${side}` }, icon("chevron", 13))
    );
    box.append(
      h("div", { class: "ea-icon" }, icon(permission ? "alert" : "sparkle", 14)),
      h(
        "div",
        { class: "ea-body" },
        h(
          "div",
          { class: "ea-title" },
          permission ? `${who} needs your OK` : `${who} asks`,
          h("span", { class: "ea-where" }, ` \xB7 ${place2}`),
          waiting.length > 1 ? h("span", { class: "ea-more" }, `+${waiting.length - 1} more`) : null
        ),
        h("div", { class: "ea-text", title: ask.text }, ask.text)
      ),
      h(
        "div",
        { class: "ea-actions" },
        permission ? h("button", { class: "btn sm", "data-action": "deny", onclick: () => void this.answerAsk(a, { askId: ask.id, behavior: "deny" }) }, "Deny") : null,
        permission ? h("button", { class: "btn sm primary", "data-action": "allow", onclick: () => void this.answerAsk(a, { askId: ask.id, behavior: "allow" }) }, "Allow") : null,
        open,
        h("button", {
          class: "btn icon sm",
          "data-action": "dismiss-ask",
          "aria-label": "Dismiss",
          "data-tip": "Dismiss",
          onclick: () => {
            this.shownAsks.add(ask.id);
            this.renderAskAlert();
          }
        }, icon("x", 14))
      )
    );
  }
  /** Where the note's pin is from the user's view. */
  pinPlace(a) {
    const el = this.anchorFor(a);
    if (!el) return "away";
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return "away";
    if (r.bottom <= 0) return "above";
    if (r.top >= innerHeight) return "below";
    return r.right <= 0 || r.left >= innerWidth ? "away" : "here";
  }
  /** The note's page path when it's another page of this site. */
  notePath(a) {
    try {
      const u = new URL(a.page.url);
      const there = u.pathname + u.search;
      return u.origin === location.origin && there !== location.pathname + location.search ? there : null;
    } catch {
      return null;
    }
  }
  /** From the alert: opens the note in the alert's place at the right side, with the answer box ready, and scrolls its pin into view. */
  showAskNote(a, side) {
    var _a, _b;
    if (a.ask) this.shownAsks.add(a.ask.id);
    const el = this.anchorFor(a);
    (_a = el == null ? void 0 : el.scrollIntoView) == null ? void 0 : _a.call(el, { block: "center", behavior: "smooth" });
    this.openPopover({ target: a.target, anchor: el, editing: a.id, docked: side });
    (_b = this.ui.popover.querySelector('[data-field="ask-answer"], [data-action="allow"]')) == null ? void 0 : _b.focus();
  }
  renderBar() {
    var _a;
    const bar = this.ui.bar;
    clear(bar);
    const all = this.store.all();
    const drafts = all.filter((a) => isUnsent(a)).length;
    if (this.options.badge) bar.append(h("span", { class: `badge env-${this.options.badge}`, title: "Environment" }, this.options.badge));
    const shortcut = formatShortcut(this.settings.shortcut);
    bar.append(
      h("button", {
        class: `btn annotate${this.mode ? " on" : ""}`,
        "aria-pressed": String(this.mode),
        "data-action": "annotate",
        "aria-label": this.mode ? "Annotating" : "Annotate",
        "aria-keyshortcuts": shortcut,
        title: `Annotate (${shortcut}): click, Shift-click, drag, or Alt-drag text. Outside annotate mode, select text and click Comment.`,
        onclick: () => this.setAnnotating(!this.mode)
      }, icon("cursor", 15), h("span", { class: "lbl" }, this.mode ? "Annotating" : "Annotate"))
    );
    if (this.options.flow) bar.append(...this.flowControls());
    else bar.append(...this.problemCounters(true));
    bar.append(
      h("button", {
        class: `btn notes${this.panel === "list" ? " on" : ""}`,
        "data-action": "list",
        "aria-expanded": String(this.panel === "list"),
        "aria-label": `Notes (${all.length}${drafts > 0 ? `, ${drafts} not sent` : ""})`,
        title: "Notes",
        onclick: () => this.notesClicked()
      }, icon("notes", 15), h("span", { class: "lbl" }, "Notes"), h("span", { class: "count" }, all.length))
    );
    const enabled = this.enabledHandlers();
    if (enabled.length > 0) bar.append(h("span", { class: "sep" }));
    for (const hd of enabled) {
      const unavailable = this.available.get(hd.name) === false;
      const sending = this.sending.has(hd.name);
      const drafts2 = all.filter((a) => isUnsent(a, hd)).length;
      bar.append(h("button", {
        class: "btn",
        "data-handler": hd.name,
        "aria-label": sending ? `${hd.label}: sending\u2026` : hd.label,
        disabled: drafts2 === 0 || unavailable || sending,
        title: unavailable ? `${hd.label} is not available` : drafts2 === 0 ? "No draft notes to send" : `Send ${drafts2} draft note${drafts2 === 1 ? "" : "s"}`,
        onclick: () => void this.sendWith(hd)
      }, sending ? h("span", { class: "spinner" }) : icon(handlerIcon(hd), 15), h("span", { class: "lbl" }, sending ? "Sending\u2026" : hd.label)));
    }
    const link = this.options.agentLink;
    if (link) {
      const st = link.state();
      const dot = st.via === null ? "off" : st.reachable === false || st.sessionEnded ? "warn" : st.session || st.open ? "on" : st.reachable ? "idle" : "off";
      const who = st.agent ?? "coding agent";
      const tip = st.via === null ? "Pair with your coding agent's session" : st.reachable === false ? "No coding agent is running for this project" : st.sessionEnded ? `The ${who} session you paired with has ended` : st.session ? `Paired with your ${who} session` : st.open ? `${st.agent ?? "Coding agent"}: not paired with a session` : "No coding agent session is open";
      if (enabled.length === 0) bar.append(h("span", { class: "sep" }));
      bar.append(h("button", {
        class: `btn claude${this.panel === "claude" ? " on" : ""}${st.via === null ? "" : " icon"}`,
        "data-action": "claude",
        "aria-expanded": String(this.panel === "claude"),
        "aria-label": tip,
        "data-tip": tip,
        onclick: () => this.panel === "claude" ? this.closeClaude() : this.openClaude()
      }, icon("agent", 15), h("i", { class: `cdot ${dot}` }), st.via === null ? h("span", { class: "lbl" }, "Pair agent") : null));
    }
    const locked = this.options.locked ?? [];
    const hasSettings = locked.length < 4 || this.handlers.some((hd) => {
      var _a2;
      return !((_a2 = this.options.alwaysOn) == null ? void 0 : _a2.includes(hd.name));
    }) || !!((_a = this.options.links) == null ? void 0 : _a.length);
    if (hasSettings) {
      bar.append(
        h("span", { class: "sep" }),
        h("button", {
          class: `btn icon${this.panel === "settings" ? " on" : ""}`,
          "data-action": "settings",
          "aria-label": "Settings",
          "aria-expanded": String(this.panel === "settings"),
          "data-tip": "Settings",
          onclick: () => this.togglePanel("settings")
        }, icon("sliders"))
      );
    }
    const close2 = this.options.onClose;
    if (close2) {
      bar.append(h("button", { class: "btn icon", "data-action": "close", "aria-label": "Hide toolbar", "data-tip": "Hide toolbar", onclick: () => close2() }, icon("x")));
    }
  }
  /** Flow: starts a recording; while recording, shows the time, stops it, and counts the page's problems. */
  flowControls() {
    var _a;
    const button = this.flowButton();
    if (!this.flowRun) {
      if (!((_a = this.options.flow) == null ? void 0 : _a.replay)) return [button, ...this.problemCounters(true)];
      const open = this.panel === "flow-mode";
      const replay = this.replayWanted();
      return [button, h("button", {
        class: `btn icon flow-menu${open ? " on" : ""}${replay ? " replay" : ""}`,
        "data-action": "flow-mode",
        "aria-haspopup": "menu",
        "aria-expanded": String(open),
        disabled: this.flowBusy || !!this.flowForm && !this.flowForm.filed.some(Boolean),
        "aria-label": `What Flow records: ${replay ? "video and replay" : "video"}`,
        "data-tip": replay ? "Recording: video + replay" : "Recording: video",
        onclick: () => {
          this.panel = open ? "none" : "flow-mode";
          this.render();
        }
      }, icon("chevron", 12))];
    }
    return [button, ...this.problemCounters(false)];
  }
  /** The error, warning and failed-request counters; `onlySome`: only the kinds there are any of. */
  problemCounters(onlySome) {
    if (onlySome && !this.options.problems) return [];
    const bumped = this.flowBumped;
    return ["error", "warning", "network"].filter((k) => !onlySome || this.flowCounts[k] > 0).map((k) => {
      const n = this.flowCounts[k];
      const label = `${n} ${n === 1 ? PROBLEM_LABEL[k].one : PROBLEM_LABEL[k].many}`;
      return h("button", {
        class: `btn problem k-${k}${n ? " has" : ""}${bumped.has(k) ? " bump" : ""}${this.panel === "problems" && this.problems.kind === k ? " on" : ""}`,
        "data-flow-count": k,
        "aria-label": label,
        "data-tip": label,
        onclick: () => this.openProblems(k)
      }, icon(PROBLEM_LABEL[k].icon, 14), h("span", { class: "n" }, n));
    });
  }
  flowButton() {
    var _a, _b;
    const recording = !!this.flowRun;
    this.flowClock = null;
    if (!recording) {
      const waiting = !!this.flowForm && !this.flowForm.filed.some(Boolean);
      return h("button", {
        class: "btn flow",
        "data-action": "flow",
        disabled: this.flowBusy || waiting,
        "aria-label": this.flowBusy ? "Flow: starting\u2026" : "Record a flow",
        title: waiting ? "Send or discard the recorded flow first." : ((_a = this.options.flow) == null ? void 0 : _a.video) === false ? `Record a flow: ${this.options.flow.pageReplay ? "a replay of this page (typed values masked) while you click through it. " : ""}Each note you add becomes a numbered step, with the page's errors and failed requests in between. Press again to stop.` : `Record a flow: a video of this tab${this.replayWanted() ? " and a replay of the page" : ""} while you click through it. Press again to stop.`,
        onclick: () => void this.toggleFlow()
      }, this.flowBusy ? h("span", { class: "spinner" }) : icon("record", 15), h("span", { class: "lbl" }, "Flow"));
    }
    const clock = h("span", { class: "clock" }, formatClock(Date.now() - this.flowRun.startedAt));
    this.flowClock = clock;
    return h("button", {
      class: "btn flow rec",
      "data-action": "flow",
      "aria-pressed": "true",
      disabled: this.flowBusy,
      "aria-label": this.flowBusy ? "Flow: stopping\u2026" : "Stop recording",
      title: ((_b = this.options.flow) == null ? void 0 : _b.video) === false ? `Recording a flow${this.options.flow.pageReplay ? " and a replay of the page" : ""}: notes you add are its steps. Press to stop.` : this.flowRun.replay ? "Recording this tab, with a replay. Press to stop." : "Recording this tab. Press to stop.",
      onclick: () => void this.toggleFlow()
    }, this.flowBusy ? h("span", { class: "spinner" }) : h("span", { class: "rec-dot", "aria-hidden": "true" }), clock, icon("stop", 13));
  }
  /** The Notes button: the host's own view of the notes when it has one, else the toolbar's list. */
  notesClicked() {
    const open = this.options.openNotes;
    if (!open || this.panel === "list") {
      this.togglePanel("list");
      return;
    }
    void Promise.resolve().then(open).catch(() => false).then((shown) => {
      if (!shown) this.togglePanel("list");
    });
  }
  togglePanel(p) {
    if (this.panel === "claude") clearInterval(this.claudePoll);
    this.panel = this.panel === p ? "none" : p;
    this.recordingShortcut = false;
    if (this.panel !== "none") this.refreshAvailability();
    this.render();
  }
  renderPanel() {
    var _a;
    const panel = this.ui.panel;
    const active = this.shadow.activeElement;
    const field = (_a = active == null ? void 0 : active.dataset) == null ? void 0 : _a.field;
    const caret = field ? [active.selectionStart, active.selectionEnd] : null;
    clear(panel);
    panel.classList.remove("flow-form");
    const flow = this.panel === "none" && !!this.flowForm && !!this.options.flow;
    panel.hidden = this.panel === "none" && !flow;
    if (this.panel === "list") this.renderList(panel);
    if (this.panel === "settings") this.renderSettings(panel);
    if (this.panel === "problems") this.renderProblems(panel);
    if (this.panel === "flow-mode") this.renderFlowMode(panel);
    if (this.panel === "claude") this.renderClaude(panel);
    if (flow) this.renderFlowForm(panel);
    if (field) {
      const el = panel.querySelector(`[data-field="${field}"]`);
      if (el && !el.disabled) {
        el.focus();
        if (caret) el.setSelectionRange(caret[0], caret[1]);
      }
    }
  }
  /** The Claude panel: sessions checked every few seconds while it's open. */
  openClaude() {
    const link = this.options.agentLink;
    if (!link) return;
    this.panel = "claude";
    clearInterval(this.claudePoll);
    void link.refresh();
    this.claudePoll = setInterval(() => {
      if (this.panel === "claude") void link.refresh();
      else clearInterval(this.claudePoll);
    }, 3e3);
    this.render();
  }
  closeClaude() {
    clearInterval(this.claudePoll);
    this.panel = "none";
    this.render();
  }
  renderClaude(panel) {
    const link = this.options.agentLink;
    const st = link.state();
    const who = st.agent ?? "your coding agent";
    panel.append(this.panelHead(st.agent ?? "Coding agent", st.project ? h("span", { class: "count" }, st.project) : void 0));
    const body = h("div", { class: "claude-help" });
    panel.append(body);
    if (st.via === null) {
      body.append(h("p", {}, "Pair this page with your coding agent's session (Claude Code, Codex, Cursor, Copilot, Gemini CLI\u2026) to send it notes: yours, and the ones you import."), ...this.pairForm(link));
      return;
    }
    if (st.reachable === false) {
      body.append(h("p", { class: "pair-error" }, `${st.agent ?? "Your coding agent"} isn't running for ${st.project ?? "this project"}. Start it in the project folder, then pair with it again.`), ...this.pairForm(link));
    } else if (st.session) {
      body.append(
        h(
          "div",
          { class: "paired" },
          h("i", { class: "cdot on" }),
          h("span", { class: "session-text" }, h("strong", {}, `Paired with ${st.session.agent ?? "your coding agent"}`), h("span", {}, sessionLine(st.session)))
        ),
        h("p", {}, "Notes you send go to this session only."),
        st.session.agent === "Claude Code" ? h("p", { class: "claude-hint" }, "For Claude to start on them as they arrive, start that session with ", h("code", {}, "claude --dangerously-load-development-channels server:agentic-ui"), '. Otherwise ask it to "fix the pending UI notes".') : h("p", { class: "claude-hint" }, `${st.session.agent ?? "The agent"} picks them up when you ask it to "fix my UI notes". Say "keep going" and it watches for more.`)
      );
    } else if (st.sessionEnded) {
      body.append(h("p", { class: "pair-error" }, "The session you paired with has ended. Pair with the one you're using:"), ...this.pairForm(link));
    } else if (st.reachable) {
      body.append(
        h("p", {}, st.open ? `Notes go to whichever ${st.agent ?? "coding agent"} session in ${st.project ?? "the project"} takes them first (${st.open} open). To send them to your session only, pair with it:` : `No coding agent session is open in ${st.project ?? "the project"}. Start ${who === "your coding agent" ? "one" : who} there and pair with it:`),
        ...this.pairForm(link)
      );
    }
    panel.append(h(
      "div",
      { class: "panel-foot" },
      h("span", {}, st.via === "env" ? "Connected by init --agent" : "Paired in this browser"),
      st.via === "paired" ? h("button", { class: "btn sm ghost", "data-action": "unpair", onclick: () => link.unpair() }, "Disconnect") : null
    ));
  }
  /** How to get a code from a coding agent's session, and the box to enter it. */
  pairForm(link) {
    const input = h("input", {
      type: "text",
      class: "pair-code",
      "data-field": "pair-code",
      placeholder: "47101-123456",
      inputmode: "numeric",
      autocomplete: "off",
      "aria-label": "Pairing code",
      value: this.pairing.code,
      oninput: () => {
        this.pairing.code = input.value;
      },
      onkeydown: (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          void pair();
        }
      }
    });
    const pair = async () => {
      if (this.pairing.busy || !input.value.trim()) return;
      this.pairing = { busy: true, code: input.value };
      this.render();
      try {
        await link.pair(input.value);
        this.pairing = { busy: false, code: "" };
      } catch (e) {
        this.pairing = { busy: false, code: input.value, error: e instanceof Error ? e.message : String(e) };
        this.render();
      }
    };
    return [
      h(
        "ol",
        {},
        h("li", {}, "Get a code from your agent: in Claude Code, type ", h("code", {}, "/agentic-ui-pair"), '; in Codex, Cursor, Copilot, Gemini CLI or Grok, ask it to "pair the toolbar". (Not connected yet? Run ', h("code", {}, "npx agentic-ui init --agent <name>"), " once and restart the agent.)"),
        h("li", {}, "Enter the code it shows:")
      ),
      h(
        "div",
        { class: "pair-row" },
        input,
        h(
          "button",
          { class: "btn sm primary", "data-action": "pair", disabled: this.pairing.busy, onclick: () => void pair() },
          this.pairing.busy ? h("span", { class: "spinner" }) : null,
          "Pair"
        )
      ),
      ...this.pairing.error ? [h("p", { class: "pair-error", role: "alert" }, this.pairing.error)] : []
    ];
  }
  panelHead(title, extra) {
    return h(
      "div",
      { class: "panel-head" },
      h("h2", {}, title, extra),
      h("button", { class: "btn icon sm ghost", "aria-label": "Close panel", onclick: () => {
        this.panel = "none";
        this.render();
      } }, icon("x", 14))
    );
  }
  renderList(panel) {
    const all = this.store.all();
    panel.append(this.panelHead("Notes", all.length > 0 ? h("span", { class: "count" }, all.length) : void 0));
    if (all.length === 0) {
      panel.append(h(
        "div",
        { class: "empty" },
        h("span", { class: "glyph" }, icon("notes", 20)),
        h("strong", {}, "No notes yet"),
        h("span", {}, `Press ${formatShortcut(this.settings.shortcut)} and click any element to leave a note.`),
        this.options.importNotes ? h("div", { class: "import-empty" }, "Or import a tester's notes: ", this.importButton()) : null
      ));
      return;
    }
    const row = (a, i, el) => {
      var _a;
      return h(
        "div",
        { class: `row${el || !this.here(a) ? "" : " detached"}`, "data-id": a.id },
        h("span", { class: `num s-${a.status}` }, i + 1),
        h(
          "button",
          {
            class: "body",
            onclick: () => {
              if (!this.here(a)) {
                this.goToNote(a);
                return;
              }
              if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
              else this.scrollToWhere(a);
              this.openPopover({ target: a.target, anchor: el, editing: a.id });
            }
          },
          h("div", { class: "comment" }, a.comment),
          h(
            "div",
            { class: "meta" },
            h("i", { class: `dot s-${a.status}` }),
            h("span", {}, `${a.status === "acknowledged" ? workingLabel(agentWho(this.handlers, a)) : STATUS_LABEL[a.status]} \xB7 ${describeTarget(a.target).title}`),
            el ? null : this.here(a) ? h("span", { class: "warn" }, "\xB7 detached") : h("span", {}, `\xB7 ${pagePath(a)}`),
            ((_a = a.extensions) == null ? void 0 : _a.imported) ? h("span", { class: "imported", title: `Imported from ${a.extensions.imported.file ?? "a file"}` }, `\xB7 from ${hostOf(a)}`) : null
          )
        ),
        h("button", { class: "btn icon sm del", "aria-label": `Delete note ${i + 1}`, onclick: () => this.deleteNote(a, el) }, icon("trash", 14))
      );
    };
    const attached = [];
    const detached = [];
    const elsewhere = [];
    all.forEach((a, i) => {
      const el = this.anchorFor(a);
      (!this.here(a) ? elsewhere : el || !primaryInfo(a.target) ? attached : detached).push(row(a, i, el));
    });
    if (attached.length > 0) panel.append(h("div", { class: "list" }, ...attached));
    if (elsewhere.length > 0) {
      panel.append(
        h("h3", {}, "On other pages"),
        h("div", { class: "list" }, ...elsewhere)
      );
    }
    if (detached.length > 0) {
      panel.append(
        h("h3", {}, "Detached"),
        h("div", { class: "note" }, "These elements weren't found after the page changed."),
        h("div", { class: "list" }, ...detached)
      );
    }
    const done2 = all.filter((a) => a.status === "resolved" || a.status === "dismissed");
    const drafts = all.filter((a) => isUnsent(a)).length;
    panel.append(h(
      "div",
      { class: "panel-foot" },
      h("span", {}, drafts > 0 ? `${drafts} draft${drafts === 1 ? "" : "s"} ready to send` : "All notes sent"),
      h("button", { class: "btn sm ghost", disabled: done2.length === 0, onclick: () => this.store.remove(done2.map((a) => a.id)) }, `Clear done (${done2.length})`)
    ));
    if (this.options.importNotes) {
      panel.insertBefore(h("div", { class: "downloads" }, h("span", {}, "Import"), this.importButton()), panel.querySelector(".panel-foot"));
    }
    const downloads = this.options.downloads ?? [];
    if (downloads.length) {
      panel.insertBefore(h(
        "div",
        { class: "downloads", role: "group", "aria-label": "Download notes" },
        h("span", {}, "Download"),
        ...downloads.map((d) => h("button", {
          class: "btn sm ghost",
          "data-download": d.id,
          disabled: this.downloading !== null,
          "aria-label": this.downloading === d.id ? `${d.label}: building\u2026` : `Download as ${d.label}`,
          onclick: () => void this.runDownload(d)
        }, this.downloading === d.id ? h("span", { class: "spinner" }) : null, d.label))
      ), panel.querySelector(".panel-foot"));
    }
  }
  /** A tester's download: the PDF, the JSON, or the JSON's ZIP with screenshots. */
  importButton() {
    const input = h("input", {
      type: "file",
      accept: ".pdf,.json,.zip,application/pdf,application/json,application/zip",
      hidden: true,
      onchange: () => {
        var _a;
        const f = (_a = input.files) == null ? void 0 : _a[0];
        input.value = "";
        if (f) void this.runImport(f);
      }
    });
    return h("span", {}, input, h("button", {
      class: "btn sm ghost",
      "data-action": "import",
      disabled: this.importing,
      "aria-label": this.importing ? "Importing\u2026" : "Import notes from an export file",
      onclick: () => input.click()
    }, this.importing ? h("span", { class: "spinner" }) : null, "From a file\u2026"));
  }
  async runImport(file) {
    const read3 = this.options.importNotes;
    if (!read3 || this.importing) return;
    this.importing = true;
    this.render();
    try {
      const { notes } = await read3(file);
      const have = new Set(this.store.all().map((a) => a.id));
      const fresh = notes.filter((a) => !have.has(a.id)).map(({ sentTo: _sent, ...a }) => {
        var _a;
        return {
          ...a,
          status: "draft",
          extensions: { ...a.extensions, imported: { ...(_a = a.extensions) == null ? void 0 : _a.imported, status: a.status } }
        };
      });
      for (const a of fresh) this.store.add(a);
      this.linkImported();
      const here = fresh.filter((a) => this.here(a)).length;
      const sites = [...new Set(fresh.map(hostOf))];
      const already = notes.length - fresh.length;
      this.toast(fresh.length === 0 ? `All ${notes.length} note${notes.length === 1 ? " is" : "s are"} already here.` : `Imported ${fresh.length} note${fresh.length === 1 ? "" : "s"}${sites.length === 1 ? ` from ${sites[0]}` : ""}: ${here} on this page.${already ? ` ${already} ${already === 1 ? "was" : "were"} already here.` : ""}`);
    } catch (e) {
      this.toast(`Couldn't import ${file.name}: ${e instanceof Error ? e.message : String(e)}`, true);
    } finally {
      this.importing = false;
      this.render();
    }
  }
  async runDownload(d) {
    if (this.downloading) return;
    this.downloading = d.id;
    this.render();
    try {
      await d.run(this.store.all());
    } catch (e) {
      this.toast(`Couldn't make the ${d.label}: ${e instanceof Error ? e.message : String(e)}`, true);
    } finally {
      this.downloading = null;
      this.render();
    }
  }
  renderSettings(panel) {
    var _a;
    const update = (patch) => {
      this.settings = { ...this.settings, ...patch };
      saveSettings(this.settingsKey, this.settings, this.storage);
      this.render();
    };
    const position = h("select", {
      "aria-label": "Toolbar position",
      onchange: () => update({ position: position.value })
    }, ...POSITIONS2.map(([v, label]) => h("option", { value: v, selected: v === this.settings.position }, label)));
    const theme = h("select", {
      "aria-label": "Toolbar theme",
      onchange: () => update({ theme: theme.value })
    }, ...THEMES2.map(([v, label]) => h("option", { value: v, selected: v === this.settings.theme }, label)));
    const locked = new Set(this.options.locked ?? []);
    const general = [
      locked.has("shortcut") ? null : h(
        "div",
        { class: "field" },
        h("span", {}, "Shortcut"),
        h("button", {
          class: `keycap${this.recordingShortcut ? " recording" : ""}`,
          "data-action": "record-shortcut",
          onclick: () => {
            this.recordingShortcut = !this.recordingShortcut;
            this.render();
          }
        }, this.recordingShortcut ? "Press keys\u2026" : formatShortcut(this.settings.shortcut))
      ),
      locked.has("theme") ? null : h("div", { class: "field" }, h("span", {}, "Theme"), h("span", { class: "select" }, theme, icon("chevron", 14))),
      locked.has("color") ? null : h(
        "div",
        { class: "field colors" },
        h("span", { id: "aui-color-label" }, "Annotation color"),
        h(
          "div",
          { class: "swatches", role: "radiogroup", "aria-labelledby": "aui-color-label" },
          ...ANNOTATION_COLORS.map((c) => {
            const on = this.settings.color === c.value;
            const sw = h("button", {
              type: "button",
              class: "swatch",
              role: "radio",
              "aria-checked": String(on),
              "aria-label": c.name,
              title: c.name,
              "data-color": c.value || "default",
              tabindex: on ? "0" : "-1",
              onclick: () => update({ color: c.value })
            });
            sw.style.setProperty("--c", c.value || "var(--accent)");
            return sw;
          })
        )
      ),
      locked.has("position") ? null : h("div", { class: "field" }, h("span", {}, "Position"), h("span", { class: "select" }, position, icon("chevron", 14)))
    ].filter((x) => x !== null);
    panel.append(this.panelHead("Settings"));
    if (general.length) panel.append(h("h3", {}, "General"), ...general);
    const switchable = this.handlers.filter((hd) => {
      var _a2;
      return !((_a2 = this.options.alwaysOn) == null ? void 0 : _a2.includes(hd.name));
    });
    if (switchable.length > 0) {
      panel.append(h("h3", {}, "Send to"));
      for (const hd of switchable) {
        const box = h("input", {
          type: "checkbox",
          class: "switch",
          checked: !this.settings.disabledHandlers.includes(hd.name),
          "data-handler-toggle": hd.name,
          onchange: () => update({
            disabledHandlers: box.checked ? this.settings.disabledHandlers.filter((n) => n !== hd.name) : [...this.settings.disabledHandlers, hd.name]
          })
        });
        const state = this.available.get(hd.name);
        const sub = !hd.available ? h("span", { class: "sub" }, hd.twoWay ? "Two-way" : "One-way") : state === void 0 ? h("span", { class: "sub" }, h("i", { class: "dot" }), "Checking\u2026") : state ? h("span", { class: "sub" }, h("i", { class: "dot ok" }), "Connected") : h("span", { class: "sub" }, h("i", { class: "dot off" }), "Not running");
        panel.append(h("div", { class: "field" }, h("label", {}, h("span", {}, h("span", {}, hd.label), sub), box)));
      }
    }
    if ((_a = this.options.links) == null ? void 0 : _a.length) {
      panel.append(h("h3", {}, "More"));
      for (const l of this.options.links) panel.append(h("button", { class: "btn sm ghost wide", onclick: () => l.onClick() }, l.label));
    }
    panel.append(h("div", { class: "panel-foot" }, h("span", {}, this.options.storage ? "Saved by the extension." : "Saved in this browser for this project.")));
  }
};
function formatClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1e3));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function formatBytes(n) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
var problemKey = (p) => `${p.seq}:${p.message}`;
function timeOfDay(at) {
  const d = new Date(at);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
}
var PROBLEM_NOUN = { error: "Error", warning: "Warning", network: "Failed request" };
function problemComment(p) {
  const lines = [`${PROBLEM_NOUN[p.kind]}: ${p.message}`];
  if (p.source) lines.push(`In ${p.source}`);
  lines.push(`On ${p.page} at ${timeOfDay(p.at)}${p.count > 1 ? `, ${p.count} times` : ""}.`);
  return lines.join("\n");
}
var PROBLEM_LABEL = {
  error: { title: "Errors", one: "error", many: "errors", icon: "alert" },
  warning: { title: "Warnings", one: "warning", many: "warnings", icon: "warning" },
  network: { title: "Network", one: "failed request", many: "failed requests", icon: "network" }
};

// packages/toolbar/src/page-flow.ts
var FLOW_MAX_MS = 30 * 6e4;
var REPLAY_MAX_BYTES = 30 * 1024 * 1024;
var RUN_KEY = "agentic-ui:flow";
var FLUSH_MS = 2e3;
var uid = () => {
  var _a, _b;
  return (((_b = (_a = globalThis.crypto) == null ? void 0 : _a.randomUUID) == null ? void 0 : _b.call(_a)) ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`).replace(/-/g, "").slice(0, 12);
};
function readRun() {
  try {
    const v = JSON.parse(sessionStorage.getItem(RUN_KEY) ?? "null");
    return v && typeof v.id === "string" && typeof v.startedAt === "number" && Date.now() - v.startedAt < FLOW_MAX_MS ? v : null;
  } catch {
    return null;
  }
}
function writeRun(r) {
  try {
    if (r) sessionStorage.setItem(RUN_KEY, JSON.stringify(r));
    else sessionStorage.removeItem(RUN_KEY);
  } catch {
  }
}
var memory = /* @__PURE__ */ new Map();
var dbPromise = null;
function db() {
  dbPromise ??= new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open("agentic-ui-flows", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("batches", { autoIncrement: true }).createIndex("flow", "flow");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}
var done = (req) => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
async function append(flow, events) {
  const d = await db();
  if (!d) {
    memory.set(flow, [...memory.get(flow) ?? [], ...events]);
    return;
  }
  await done(d.transaction("batches", "readwrite").objectStore("batches").add({ flow, at: Date.now(), events }));
}
async function readEvents(flow) {
  var _a;
  const d = await db();
  if (!d) return ((_a = memory.get(flow)) == null ? void 0 : _a.slice()) ?? [];
  const batches = await done(d.transaction("batches").objectStore("batches").index("flow").getAll(flow));
  return batches.flatMap((b) => b.events).sort((a, b) => a.timestamp - b.timestamp);
}
async function forget(flow) {
  if (flow) memory.delete(flow);
  const d = await db();
  if (!d) return;
  const store = d.transaction("batches", "readwrite").objectStore("batches");
  const cursor = store.openCursor();
  const old = Date.now() - 24 * 60 * 6e4;
  await new Promise((resolve) => {
    cursor.onsuccess = () => {
      const c = cursor.result;
      if (!c) {
        resolve();
        return;
      }
      const b = c.value;
      if (flow ? b.flow === flow : b.at < old) c.delete();
      c.continue();
    };
    cursor.onerror = () => resolve();
  });
}
function replayFileName(startedAt) {
  const d = new Date(startedAt);
  const p = (n) => String(n).padStart(2, "0");
  return `flow-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}-replay.html`;
}
function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3e4);
}
function pageFlow(o) {
  let run = null;
  let stopRecording = null;
  let buffer = [];
  let bytes = 0;
  let flushTimer;
  let limit;
  let writing = Promise.resolve();
  const finished = /* @__PURE__ */ new Map();
  const counts = (from, to = Infinity) => o.problems ? problemCounts(o.problems.list().filter((p) => p.at >= from && p.at <= to)) : void 0;
  const flush = () => {
    if (!run || !buffer.length) return writing;
    const id = run.id;
    const batch = buffer;
    buffer = [];
    writing = writing.then(() => append(id, batch)).catch(() => {
    });
    return writing;
  };
  const onHide = () => {
    void flush();
  };
  async function startReplay(r) {
    const { recordPage } = await import("./record-4BCRL2A2.js");
    if (run !== r) return false;
    stopRecording = recordPage((e) => {
      buffer.push(e);
      bytes += JSON.stringify(e.data ?? null).length + 40;
      if (bytes > REPLAY_MAX_BYTES) void ended(`Stopped: the replay reached ${REPLAY_MAX_BYTES / 1024 / 1024} MB.`);
    }, { ...o.mask ? { mask: o.mask } : {} });
    if (!stopRecording) return false;
    flushTimer = setInterval(flush, FLUSH_MS);
    addEventListener("pagehide", onHide);
    return true;
  }
  function begin(r) {
    run = r;
    limit = setTimeout(() => void ended(`Stopped at the ${FLOW_MAX_MS / 6e4}-minute limit.`), Math.max(0, r.startedAt + FLOW_MAX_MS - Date.now()));
    writeRun(r);
  }
  async function finish() {
    const r = run;
    if (!r) throw new Error("No flow is recording.");
    try {
      stopRecording == null ? void 0 : stopRecording();
    } catch {
    }
    stopRecording = null;
    clearInterval(flushTimer);
    clearTimeout(limit);
    removeEventListener("pagehide", onHide);
    await flush();
    run = null;
    writeRun(null);
    const events = r.replay ? await readEvents(r.id).catch(() => []) : [];
    const d = { ...r, durationMs: Date.now() - r.startedAt, events };
    finished.set(d.id, d);
    const size = events.length ? JSON.stringify(events).length : 0;
    const c = counts(d.startedAt);
    return { id: d.id, durationMs: d.durationMs, bytes: size, ...c ? { counts: c } : {} };
  }
  async function ended(message) {
    var _a;
    if (!run) return;
    const rec = await finish();
    (_a = o.toolbar()) == null ? void 0 : _a.flowStopped(rec, message);
  }
  async function replayOf(d, title) {
    var _a;
    if (!d.events.length) return null;
    const [{ replayFile }, { replayMarkers }] = await Promise.all([import("./file-DIXJMHHG.js"), import("./src-HKDCQT73.js")]);
    const steps = ((_a = o.toolbar()) == null ? void 0 : _a.annotations.filter((a) => {
      var _a2;
      return ((_a2 = a.flow) == null ? void 0 : _a2.id) === d.id;
    })) ?? [];
    const events = o.problems ? flowEvents(o.problems.list(), d.startedAt).filter((e) => e.t <= d.durationMs) : [];
    return replayFile({ startedAt: d.startedAt, durationMs: d.durationMs, page: d.page }, title, { events: d.events, startedAt: d.startedAt, markers: replayMarkers(steps, events) });
  }
  const kept = readRun();
  if (kept) {
    begin(kept);
    if (kept.replay) void startReplay(kept);
  }
  void forget().catch(() => {
  });
  const host = {
    video: false,
    pageReplay: o.replay,
    ...kept ? { running: { id: kept.id, startedAt: kept.startedAt, ...counts(kept.startedAt) ? { counts: counts(kept.startedAt) } : {} } } : {},
    async start() {
      var _a;
      if (run) return { id: run.id, startedAt: run.startedAt };
      const r = {
        id: uid(),
        startedAt: Date.now(),
        replay: o.replay,
        page: { url: sanitizeUrl(location.href), title: document.title },
        size: { width: innerWidth, height: innerHeight }
      };
      buffer = [];
      bytes = 0;
      begin(r);
      if (r.replay && !await startReplay(r).catch(() => false)) {
        r.replay = false;
        writeRun(r);
        (_a = o.toolbar()) == null ? void 0 : _a.notify("The replay couldn't start on this page. The flow records your steps and the page's problems.", true);
      }
      return { id: r.id, startedAt: r.startedAt, counts: { error: 0, warning: 0, network: 0 } };
    },
    stop: finish,
    events: async () => run && o.problems ? flowEvents(o.problems.list(), run.startedAt) : [],
    ...o.replay ? {
      watch(rec) {
        const d = finished.get(rec.id);
        if (!d) return;
        const tab = window.open("", "_blank");
        void replayOf(d, "").then((file) => {
          if (!file) {
            tab == null ? void 0 : tab.close();
            return;
          }
          const url = URL.createObjectURL(file);
          if (tab) tab.location.href = url;
          else save(file, replayFileName(d.startedAt));
          setTimeout(() => URL.revokeObjectURL(url), 6e4);
        });
      }
    } : {},
    async discard(rec) {
      finished.delete(rec.id);
      await forget(rec.id).catch(() => {
      });
    },
    send: {
      label: "Save as a note",
      available: async () => true,
      async run(rec, form) {
        const d = finished.get(rec.id);
        const toolbar = o.toolbar();
        if (!d || !toolbar) throw new Error("This recording is no longer here. Record it again.");
        const steps = toolbar.annotations.filter((a) => {
          var _a;
          return ((_a = a.flow) == null ? void 0 : _a.id) === d.id;
        }).sort((a, b) => a.flow.step - b.flow.step);
        const events = o.problems ? flowEvents(o.problems.list(), d.startedAt).filter((e) => e.t <= d.durationMs) : [];
        const replay = await replayOf(d, form.title).catch(() => null);
        const file = replay ? replayFileName(d.startedAt) : void 0;
        const c = counts(d.startedAt, d.startedAt + d.durationMs);
        let note = flowNote({
          id: d.id,
          title: form.title,
          description: form.description,
          page: d.page,
          startedAt: new Date(d.startedAt).toISOString(),
          durationMs: d.durationMs,
          size: d.size,
          ...o.env ? { env: o.env } : {},
          steps,
          events,
          ...c ? { counts: c } : {}
        });
        note = {
          ...note,
          status: "draft",
          comment: note.comment.replace("Steps: notes the developer added while recording. Each is its own annotation, with its element and source:", "Steps: notes added while recording, each also its own note with its element and screenshot:").replace(/ \(annotation [^)]+\)$/gm, "") + (file ? `

Replay: ${file}, downloaded with this note. Open it in a browser to watch the flow, with its steps and problems marked.` : "")
        };
        if (o.prepare) note = await o.prepare(note).catch(() => note);
        toolbar.addNotes([note]);
        if (replay) save(replay, file);
        void forget(d.id).catch(() => {
        });
        return {
          message: `Saved in Notes${steps.length ? `, with its ${steps.length} step${steps.length === 1 ? "" : "s"}` : ""}.${file ? ` The replay downloaded as ${file}.` : ""}`,
          recordingKept: !!replay
        };
      }
    }
  };
  return host;
}

// packages/toolbar/src/journey.ts
var STORE_KEY2 = "agentic-ui:journey";
var KEEP2 = 20;
var LOG2 = "__agenticUIJourney";
function load2() {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE_KEY2) ?? "[]");
    return Array.isArray(v) ? v.filter((p) => typeof p === "string") : [];
  } catch {
    return [];
  }
}
function watchJourney() {
  const g = globalThis;
  const running = g[LOG2];
  if (running) return running;
  const paths = load2();
  const visit = () => {
    const here = location.pathname;
    if (paths.at(-1) === here) return;
    paths.push(here);
    if (paths.length > KEEP2) paths.shift();
    try {
      sessionStorage.setItem(STORE_KEY2, JSON.stringify(paths));
    } catch {
    }
  };
  visit();
  const originals = { pushState: history.pushState, replaceState: history.replaceState };
  for (const name of ["pushState", "replaceState"]) {
    const fn = originals[name];
    history[name] = function(...args) {
      const r = fn.apply(this, args);
      try {
        visit();
      } catch {
      }
      return r;
    };
  }
  addEventListener("popstate", visit);
  const journey = {
    before(max = 6) {
      const list2 = paths.slice();
      while (list2.at(-1) === location.pathname) list2.pop();
      return list2.slice(-max);
    },
    dispose() {
      history.pushState = originals.pushState;
      history.replaceState = originals.replaceState;
      removeEventListener("popstate", visit);
      if (g[LOG2] === journey) delete g[LOG2];
    }
  };
  g[LOG2] = journey;
  return journey;
}

// packages/toolbar/src/config.ts
var FEATURES = ["textComments", "areaNotes", "screenshots", "replay", "flow", "console", "network", "sourceInfo", "deviceInfo", "export", "import", "improve", "agent"];
var EXPORT_FORMATS = ["copy", "pdf", "csv", "html", "md", "json"];
var UI_SETTINGS = ["theme", "position", "shortcut", "color"];
var ACCESS_MODES = ["open", "url-flag", "passcode"];
var THEMES3 = ["dark", "light", "system"];
var POSITIONS3 = ["bottom-right", "bottom-left", "top-right", "top-left"];
var SECTIONS = ["expected", "actual", "steps", "severity"];
var NOT_BUILT = ["replay", "improve"];
var KEYS = {
  "": ["environments", "access", "badge", "features", "fields", "privacy", "ui", "build"],
  access: ["mode", "param", "passcode"],
  features: FEATURES,
  fields: ["types", "severities", "titleFormat", "required", "language"],
  privacy: ["mask", "keepUrlParams"],
  ui: ["theme", "position", "shortcut", "color", "userCanChange"],
  build: ["version"],
  "features.screenshots": ["max"],
  "features.replay": ["minutes"],
  "features.flow": ["replay"]
};
function defineConfig(config) {
  return config;
}
function unknownKeys(obj, path, errors) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
  const known = KEYS[path];
  if (!known) return;
  for (const key of Object.keys(obj)) {
    const at = path ? `${path}.${key}` : key;
    if (!known.includes(key)) {
      const near = known.find((k) => close(k, key));
      errors.push(`${at} is not a setting.${near ? ` Did you mean ${path ? `${path}.` : ""}${near}?` : ` Known: ${known.join(", ")}.`}`);
      continue;
    }
    unknownKeys(obj[key], at, errors);
  }
}
function close(a, b) {
  const x = a.toLowerCase(), y = b.toLowerCase();
  if (x === y) return true;
  if (Math.abs(x.length - y.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (x.length > y.length) i++;
    else if (y.length > x.length) j++;
    else if (x[i] === y[j + 1] && x[i + 1] === y[j]) {
      i += 2;
      j += 2;
    } else {
      i++;
      j++;
    }
  }
  return edits + (x.length - i) + (y.length - j) <= 1;
}
var isStrings = (v) => Array.isArray(v) && v.every((s) => typeof s === "string");
var list = (v) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
function bool(v, name, errors) {
  if (v === void 0 || v.trim() === "") return void 0;
  const s = v.trim().toLowerCase();
  if (["1", "true", "on", "yes"].includes(s)) return true;
  if (["0", "false", "off", "no"].includes(s)) return false;
  errors.push(`${name} must be true or false, not "${v}".`);
  return void 0;
}
function passcodeText(passcode) {
  return `agentic-ui:${passcode.trim()}`;
}
async function hashPasscode(passcode) {
  const bytes = new TextEncoder().encode(passcodeText(passcode));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function resolveConfig(input = {}) {
  var _a, _b, _c, _d;
  const errors = [];
  const warnings = [];
  const raw = input.config ?? {};
  const env = input.env ?? {};
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) errors.push("The config must be an object, e.g. defineConfig({ ... }).");
  const c = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? raw : {};
  unknownKeys(c, "", errors);
  const environment = (env.AGENTIC_UI_ENV || env.APP_ENV || input.fallbackEnvironment || "development").trim();
  let environments = ["development"];
  if (c.environments !== void 0) {
    if (isStrings(c.environments)) environments = c.environments.map((e) => e.trim());
    else errors.push('environments must be a list of names, e.g. ["development", "staging"].');
  }
  const forced = bool(env.AGENTIC_UI_ENABLED, "AGENTIC_UI_ENABLED", errors);
  const enabled = forced ?? environments.includes(environment);
  const access = c.access ?? {};
  let mode = environment === "development" ? "open" : "url-flag";
  const modeIn = ((_a = env.AGENTIC_UI_ACCESS) == null ? void 0 : _a.trim()) || access.mode;
  if (modeIn !== void 0) {
    if (ACCESS_MODES.includes(modeIn)) mode = modeIn;
    else errors.push(`access.mode must be one of ${ACCESS_MODES.join(", ")}, not "${modeIn}".`);
  }
  let param = "feedback";
  if (access.param !== void 0) {
    if (typeof access.param === "string" && /^[\w-]+$/.test(access.param)) param = access.param;
    else errors.push("access.param must be a URL parameter name: letters, digits, - or _.");
  }
  const passcode = env.AGENTIC_UI_PASSCODE ?? access.passcode;
  let passcodeHash;
  if (mode === "passcode") {
    if (typeof passcode === "string" && passcode.trim()) {
      if (input.sha256) passcodeHash = input.sha256(passcodeText(passcode));
      else errors.push('access.mode is "passcode", which needs the build plugin to hash the passcode.');
    } else if (enabled) errors.push('access.mode is "passcode" but no passcode is set. Set AGENTIC_UI_PASSCODE.');
  } else if (passcode) {
    warnings.push(`A passcode is set but access.mode isn't "passcode", so it isn't used.`);
  }
  if (access.passcode && enabled && mode === "passcode") {
    warnings.push("access.passcode is in the config file. Prefer AGENTIC_UI_PASSCODE, so it isn't committed.");
  }
  let badge = environment === "development" ? void 0 : environment.charAt(0).toUpperCase() + environment.slice(1);
  const badgeIn = env.AGENTIC_UI_BADGE !== void 0 ? ["off", "false", ""].includes(env.AGENTIC_UI_BADGE.trim().toLowerCase()) ? false : env.AGENTIC_UI_BADGE.trim() : c.badge;
  if (badgeIn === false) badge = void 0;
  else if (typeof badgeIn === "string") badge = badgeIn.trim() || void 0;
  else if (badgeIn !== void 0) errors.push("badge must be text or false.");
  const features = resolveFeatures(c.features, env, environment, errors, warnings);
  const fields = resolveFields(c.fields, errors);
  const privacy = resolvePrivacy(c.privacy, errors);
  const ui = resolveUi(c.ui, errors);
  let version = ((_b = env.AGENTIC_UI_VERSION) == null ? void 0 : _b.trim()) || void 0;
  if (!version && ((_c = c.build) == null ? void 0 : _c.version) !== void 0) {
    const v = c.build.version;
    if (typeof v !== "string") errors.push('build.version must be text, e.g. "env:GIT_SHA".');
    else if (v.startsWith("env:")) {
      const name = v.slice(4).trim();
      version = ((_d = env[name]) == null ? void 0 : _d.trim()) || void 0;
      if (!version && enabled) warnings.push(`build.version reads ${name}, which isn't set in this build.`);
    } else version = v.trim() || void 0;
  }
  const config = {
    version: 1,
    enabled,
    environment,
    access: passcodeHash ? { mode, param, passcodeHash } : { mode, param },
    ...badge ? { badge } : {},
    features,
    fields,
    privacy,
    ui,
    build: version ? { version } : {}
  };
  return { config, errors: errors.map((e) => `Agentic UI config: ${e}`), warnings: warnings.map((w) => `Agentic UI config: ${w}`) };
}
function resolveFeatures(f, env, environment, errors, warnings) {
  const out = {
    textComments: true,
    areaNotes: true,
    screenshots: { max: 5 },
    replay: { minutes: 3 },
    flow: { replay: true },
    console: true,
    network: true,
    sourceInfo: true,
    deviceInfo: true,
    export: [...EXPORT_FORMATS],
    import: environment === "development",
    improve: false,
    agent: environment === "development"
  };
  const asked = /* @__PURE__ */ new Set();
  const given = f ?? {};
  if (typeof given !== "object" || Array.isArray(given)) {
    errors.push("features must be an object.");
    return out;
  }
  const flag = (name) => {
    const v = given[name];
    if (v === void 0) return;
    if (typeof v !== "boolean") {
      errors.push(`features.${name} must be true or false.`);
      return;
    }
    out[name] = v;
    if (v) asked.add(name);
  };
  for (const n of ["textComments", "areaNotes", "console", "network", "sourceInfo", "deviceInfo", "import", "improve", "agent"]) flag(n);
  const num = (v, at, min, max) => {
    if (v === void 0) return void 0;
    if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) {
      errors.push(`${at} must be a whole number from ${min} to ${max}.`);
      return void 0;
    }
    return v;
  };
  if (given.screenshots !== void 0) {
    const s = given.screenshots;
    if (s === false) out.screenshots = false;
    else if (s === true) {
      out.screenshots = { max: 5 };
      asked.add("screenshots");
    } else if (typeof s === "object" && s) {
      out.screenshots = { max: num(s.max, "features.screenshots.max", 1, 5) ?? 5 };
      asked.add("screenshots");
    } else errors.push("features.screenshots must be true, false or { max }.");
  }
  if (given.replay !== void 0) {
    const r = given.replay;
    if (r === false) out.replay = false;
    else if (r === true) {
      out.replay = { minutes: 3 };
      asked.add("replay");
    } else if (typeof r === "object" && r) {
      out.replay = { minutes: num(r.minutes, "features.replay.minutes", 1, 10) ?? 3 };
      asked.add("replay");
    } else errors.push("features.replay must be true, false or { minutes }.");
  }
  if (given.flow !== void 0) {
    const fl = given.flow;
    if (fl === false) out.flow = false;
    else if (fl === true) {
      out.flow = { replay: true };
      asked.add("flow");
    } else if (typeof fl === "object" && fl) {
      if (fl.replay !== void 0 && typeof fl.replay !== "boolean") errors.push("features.flow.replay must be true or false.");
      out.flow = { replay: fl.replay !== false };
      asked.add("flow");
    } else errors.push("features.flow must be true, false or { replay }.");
  }
  if (given.export !== void 0) {
    const e = given.export;
    if (e === true) out.export = [...EXPORT_FORMATS];
    else if (e === false) out.export = [];
    else if (isStrings(e)) {
      const bad = e.filter((x) => !EXPORT_FORMATS.includes(x));
      if (bad.length) errors.push(`features.export has ${bad.map((b) => `"${b}"`).join(", ")}. Formats: ${EXPORT_FORMATS.join(", ")}.`);
      out.export = EXPORT_FORMATS.filter((x) => e.includes(x));
    } else errors.push(`features.export must be true, false or a list of ${EXPORT_FORMATS.join(", ")}.`);
  }
  for (const item of list(env.AGENTIC_UI_FEATURES)) {
    const off = item.startsWith("-");
    const name = off ? item.slice(1) : item.replace(/^\+/, "");
    if (!FEATURES.includes(name)) {
      const near = FEATURES.find((k) => close(k, name));
      errors.push(`AGENTIC_UI_FEATURES has "${item}", which isn't a feature.${near ? ` Did you mean ${off ? "-" : ""}${near}?` : ""}`);
      continue;
    }
    const n = name;
    if (n === "screenshots") out.screenshots = off ? false : out.screenshots || { max: 5 };
    else if (n === "replay") out.replay = off ? false : out.replay || { minutes: 3 };
    else if (n === "flow") out.flow = off ? false : out.flow || { replay: true };
    else if (n === "export") out.export = off ? [] : out.export.length ? out.export : [...EXPORT_FORMATS];
    else out[n] = !off;
    if (off) asked.delete(n);
    else asked.add(n);
  }
  for (const n of NOT_BUILT) {
    if (asked.has(n)) warnings.push(`features.${n} is on, but the npm package doesn't do it yet. It has no effect for now.`);
  }
  return out;
}
function resolveFields(f, errors) {
  if (f === void 0 || f === false) return null;
  if (typeof f !== "object" || f === null || Array.isArray(f)) {
    errors.push("fields must be false or an object.");
    return null;
  }
  const rules = { ...DEFAULT_RULES, severities: DEFAULT_RULES.severities.map((x) => ({ ...x })), types: [...DEFAULT_RULES.types], required: [] };
  if (f.types !== void 0) {
    if (isStrings(f.types) && f.types.some((t) => t.trim())) rules.types = f.types.map((t) => t.trim()).filter(Boolean);
    else errors.push("fields.types must be a list of names.");
  }
  if (f.severities !== void 0) {
    const sev = [];
    const ok = Array.isArray(f.severities) && f.severities.every((s) => {
      var _a;
      if (typeof s === "string" && s.trim()) {
        sev.push({ name: s.trim(), definition: "" });
        return true;
      }
      if (s && typeof s === "object" && typeof s.name === "string" && s.name.trim() && (s.definition === void 0 || typeof s.definition === "string")) {
        sev.push({ name: s.name.trim(), definition: ((_a = s.definition) == null ? void 0 : _a.trim()) ?? "" });
        return true;
      }
      return false;
    });
    if (ok && sev.length) rules.severities = sev;
    else errors.push("fields.severities must be a list of names or { name, definition }, most severe first.");
  }
  if (f.titleFormat !== void 0) {
    if (typeof f.titleFormat === "string" && f.titleFormat.trim()) rules.titleFormat = f.titleFormat.trim();
    else errors.push('fields.titleFormat must be text, e.g. "[{type}] {summary}".');
  }
  if (f.required !== void 0) {
    if (isStrings(f.required) && f.required.every((s) => SECTIONS.includes(s))) rules.required = f.required;
    else errors.push(`fields.required must be a list of ${SECTIONS.join(", ")}.`);
  }
  if (f.language !== void 0) {
    if (typeof f.language === "string") rules.language = f.language.trim();
    else errors.push('fields.language must be text, e.g. "English".');
  }
  return rules;
}
function resolvePrivacy(p, errors) {
  const out = { mask: [], keepUrlParams: [] };
  if (p === void 0) return out;
  if (p.mask !== void 0) {
    if (isStrings(p.mask)) out.mask = p.mask.map((s) => s.trim()).filter(Boolean);
    else errors.push("privacy.mask must be a list of CSS selectors.");
  }
  if (p.keepUrlParams !== void 0) {
    if (isStrings(p.keepUrlParams)) out.keepUrlParams = p.keepUrlParams.map((s) => s.trim()).filter(Boolean);
    else errors.push("privacy.keepUrlParams must be a list of parameter names.");
  }
  return out;
}
function normalizeShortcut(input) {
  const parts = input.split("+").map((p) => p.trim()).filter(Boolean);
  const key = parts.pop();
  if (!key || parts.length === 0) return null;
  const names = { ctrl: "Ctrl", control: "Ctrl", alt: "Alt", option: "Alt", shift: "Shift", meta: "Meta", cmd: "Meta", command: "Meta" };
  const mods = parts.map((p) => names[p.toLowerCase()]);
  if (mods.some((m) => !m)) return null;
  const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : /^\d$/.test(key) ? `Digit${key}` : key;
  const out = [...new Set(mods)].join("+") + "+" + code;
  return parseShortcut(out) ? out : null;
}
function resolveUi(u, errors) {
  const out = { defaults: {}, userCanChange: [...UI_SETTINGS] };
  if (u === void 0) return out;
  if (u.theme !== void 0) {
    if (THEMES3.includes(u.theme)) out.defaults.theme = u.theme;
    else errors.push(`ui.theme must be one of ${THEMES3.join(", ")}.`);
  }
  if (u.position !== void 0) {
    if (POSITIONS3.includes(u.position)) out.defaults.position = u.position;
    else errors.push(`ui.position must be one of ${POSITIONS3.join(", ")}.`);
  }
  if (u.shortcut !== void 0) {
    const sc = typeof u.shortcut === "string" ? normalizeShortcut(u.shortcut) : null;
    if (sc) out.defaults.shortcut = sc;
    else errors.push('ui.shortcut must be modifiers and a key, e.g. "Alt+Shift+A" or "Ctrl+Shift+KeyF".');
  }
  if (u.color !== void 0) {
    if (typeof u.color === "string" && (u.color === "" || /^#[0-9a-f]{6}$/i.test(u.color))) out.defaults.color = u.color;
    else errors.push('ui.color must be a colour like "#0b7ae3", or "" for the default.');
  }
  if (u.userCanChange !== void 0) {
    if (isStrings(u.userCanChange) && u.userCanChange.every((s) => UI_SETTINGS.includes(s))) out.userCanChange = u.userCanChange;
    else errors.push(`ui.userCanChange must be a list of ${UI_SETTINGS.join(", ")}.`);
  }
  return out;
}

// packages/toolbar/src/agent-link.ts
var PAIRING = "agentic-ui:claude-pairing";
function readPairing() {
  try {
    const v = JSON.parse(localStorage.getItem(PAIRING) ?? "null");
    return v && typeof v.port === "number" && typeof v.token === "string" ? v : null;
  } catch {
    return null;
  }
}
var isMcp = (h2) => h2.name === "mcp" && typeof h2.sessions === "function";
async function agentLink(handlers, changed) {
  var _a;
  const fromEnv = handlers.find(isMcp) ?? null;
  const make = async (p) => (await import("./claude.js")).mcp({ port: p.port, token: p.token });
  let pairing = readPairing();
  let paired = pairing ? await make(pairing) : null;
  const current = () => paired ?? fromEnv;
  const listeners = /* @__PURE__ */ new Set();
  const fresh = () => ({
    via: paired ? "paired" : fromEnv ? "env" : null,
    reachable: null,
    ...(pairing == null ? void 0 : pairing.project) ? { project: pairing.project } : {},
    session: null,
    sessionEnded: false,
    open: 0
  });
  let st = fresh();
  const notify = () => {
    for (const fn of listeners) {
      try {
        fn();
      } catch {
      }
    }
  };
  const named = (live = []) => {
    const names = [...new Set(live.map((s) => s.agent).filter((a) => !!a))];
    return (pairing == null ? void 0 : pairing.agent) ?? (names.length === 1 ? names[0] : void 0);
  };
  const nameIt = (agent) => {
    var _a2, _b;
    if (agent) (_b = (_a2 = current()) == null ? void 0 : _a2.setAgent) == null ? void 0 : _b.call(_a2, agent);
  };
  nameIt(pairing == null ? void 0 : pairing.agent);
  (_a = current()) == null ? void 0 : _a.setSession((pairing == null ? void 0 : pairing.session) ?? null, true);
  const link = {
    state: () => st,
    async refresh() {
      const h2 = current();
      if (!h2) return;
      try {
        const feed = await h2.sessions();
        const live = feed.sessions.filter((s) => s.connected);
        const mine = (pairing == null ? void 0 : pairing.session) ? live.find((s) => s.id === pairing.session) ?? null : null;
        const agent = (mine == null ? void 0 : mine.agent) ?? named(live);
        nameIt(agent);
        st = { ...st, reachable: true, project: feed.project, session: mine, sessionEnded: !!(pairing == null ? void 0 : pairing.session) && !mine, open: live.length, ...agent ? { agent } : {} };
      } catch {
        st = { ...st, reachable: false, session: null, open: 0 };
      }
      notify();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    async pair(code) {
      const { pairBridge } = await import("./claude.js");
      const p = await pairBridge(code);
      pairing = { port: p.port, token: p.token, project: p.project, ...p.session ? { session: p.session.id, ...p.session.agent ? { agent: p.session.agent } : {} } : {} };
      try {
        localStorage.setItem(PAIRING, JSON.stringify(pairing));
      } catch {
      }
      paired = await make(pairing);
      paired.setSession(pairing.session ?? null, true);
      nameIt(pairing.agent);
      st = { ...fresh(), session: p.session ?? null, reachable: true, ...pairing.agent ? { agent: pairing.agent } : {} };
      changed();
    },
    unpair() {
      try {
        localStorage.removeItem(PAIRING);
      } catch {
      }
      pairing = null;
      paired = null;
      fromEnv == null ? void 0 : fromEnv.setSession(null);
      st = fresh();
      changed();
    }
  };
  return { link, handler: current };
}

// packages/toolbar/src/start.ts
var AGENT_HANDLERS = ["mcp"];
var COPY_HANDLER = "clipboard";
var ACCESS_KEY = "agentic-ui:access";
var DOWNLOAD_LABELS = { pdf: "PDF", csv: "Spreadsheet", html: "Web page", md: "Markdown", json: "JSON" };
function start(input, extras = {}) {
  let toolbar = null;
  let stopped = false;
  const handle = {
    get toolbar() {
      return toolbar;
    },
    destroy() {
      stopped = true;
      toolbar == null ? void 0 : toolbar.destroy();
      toolbar = null;
      letGo();
    }
  };
  let problems = null;
  let journey = null;
  const letGo = () => {
    problems == null ? void 0 : problems.dispose();
    problems = null;
    journey == null ? void 0 : journey.dispose();
    journey = null;
  };
  let config = null;
  try {
    config = typeof input === "string" ? JSON.parse(input) : input || null;
  } catch {
    console.warn("Agentic UI: the config from the build is not valid JSON.");
  }
  if (!config || !config.enabled || typeof document === "undefined") return handle;
  const c = config;
  if (c.features.console || c.features.network) problems = watchProblems({ console: c.features.console, network: c.features.network });
  if (c.features.deviceInfo) journey = watchJourney();
  void allowed(c.access).then(async (ok) => {
    if (!ok || stopped) {
      letGo();
      return;
    }
    const agent = c.features.agent ? await agentLink(extras.handlers ?? [], () => {
      if (!stopped) mount("claude");
    }).catch(() => null) : null;
    const mount = (panel) => {
      const own = agent == null ? void 0 : agent.handler();
      const handlers = [...(extras.handlers ?? []).filter((hd) => hd.name !== "mcp"), ...own ? [own] : []];
      toolbar = init(toolbarOptions(c, { ...extras, handlers, ...agent ? { agentLink: agent.link } : {}, ...panel ? { initialPanel: panel } : {} }, { problems, journey, toolbar: () => toolbar }));
    };
    if (!stopped) mount();
  });
  return handle;
}
function toolbarOptions(config, extras = {}, runtime = {}) {
  var _a, _b;
  const f = config.features;
  const log = runtime.problems ?? null;
  const handlers = (extras.handlers ?? []).filter((hd) => {
    if (AGENT_HANDLERS.includes(hd.name)) return f.agent;
    if (hd.name === COPY_HANDLER) return f.export.includes("copy");
    return true;
  });
  const rules = config.fields;
  const formats = f.export.filter((x) => x !== "copy");
  const build = buildInfo(config);
  const enrich = extras.enrich;
  const shots = f.screenshots;
  const mask = config.privacy.mask.join(", ");
  let warned = false;
  const device = f.deviceInfo;
  const journey = runtime.journey ?? null;
  const steps = build || shots || enrich || log || device;
  const withBuild = async (a) => build ? { ...a, build: { ...build, ...a.build } } : a;
  const toolbarRef = runtime.toolbar;
  return {
    ...extras,
    handlers,
    defaults: { ...config.ui.defaults, ...extras.defaults },
    locked: UI_SETTINGS.filter((k) => !config.ui.userCanChange.includes(k)),
    capture: { text: f.textComments, area: f.areaNotes, source: f.sourceInfo, ...extras.capture },
    privacy: { mask: [...config.privacy.mask, ...((_a = extras.privacy) == null ? void 0 : _a.mask) ?? []], keepUrlParams: [...config.privacy.keepUrlParams, ...((_b = extras.privacy) == null ? void 0 : _b.keepUrlParams) ?? []] },
    ...config.badge && !extras.badge ? { badge: config.badge } : {},
    // Ticket fields with no model: the tester fills them in.
    ...rules && !extras.improve ? { improve: { settings: async () => ({ rules, model: null }), run: () => Promise.reject(new Error("No model is set up for Improve.")) } } : {},
    // The export code loads on the first click, so pages that never download don't carry it.
    ...formats.length && !extras.downloads ? { downloads: formats.map((format) => ({
      id: format,
      label: DOWNLOAD_LABELS[format],
      async run(notes) {
        const x = await import("./src-O2T4ZMOI.js");
        x.download(await x.buildExport(format, x.siteOf(notes, location.origin, config.badge ?? config.environment)));
      }
    })) } : {},
    ...shots ? { maxScreenshots: shots.max } : {},
    // The reader loads on the first import.
    ...f.import && !extras.importNotes ? { importNotes: async (file) => {
      const { readExport } = await import("./src-O2T4ZMOI.js");
      return readExport(new Uint8Array(await file.arrayBuffer()), file.name);
    } } : {},
    ...log && !extras.problems ? { problems: { list: () => log.list(), subscribe: (fn) => log.subscribe(fn), prepare: withBuild } } : {},
    ...f.flow && toolbarRef && !extras.flow ? { flow: pageFlow({
      problems: log,
      replay: f.flow.replay,
      toolbar: toolbarRef,
      prepare: withBuild,
      ...config.privacy.mask.length ? { mask: config.privacy.mask } : {},
      ...config.badge ?? config.environment ? { env: config.badge ?? config.environment } : {}
    }) } : {},
    ...steps ? {
      enrich: async (a, ctx) => {
        let next = await withBuild(a);
        if (device) {
          const before = (journey == null ? void 0 : journey.before()) ?? [];
          next = { ...next, details: { ...next.details, ...await setupDetails(), ...before.length ? { journey: before } : {} } };
        }
        if (log) next = { ...next, details: { ...next.details, ...recentProblems(log.list(), f.console, f.network) } };
        if (shots) {
          try {
            const { noteScreenshot } = await import("./page-entry-OYJ36CKR.js");
            next = { ...next, screenshot: await noteScreenshot(next, ctx, { mask }) };
          } catch (err) {
            if (!warned) {
              warned = true;
              console.warn("Agentic UI: saved without a screenshot.", err);
            }
          }
        }
        return enrich ? enrich(next, ctx) : next;
      }
    } : {}
  };
}
function recentProblems(list2, errors, requests, now = Date.now()) {
  const recent = list2.filter((p) => now - p.at <= 5 * 6e4);
  const secondsAgo = (p) => Math.max(0, Math.round((now - p.at) / 1e3));
  return {
    ...errors ? { errors: recent.filter((p) => p.kind === "error").slice(-10).map((p) => ({ message: p.message, ...p.source ? { source: p.source } : {}, count: p.count, secondsAgo: secondsAgo(p) })) } : {},
    ...requests ? { requests: recent.filter((p) => p.kind === "network" && p.request).slice(-10).map((p) => ({ url: `${p.request.method} ${p.request.url}`, status: p.request.status ?? 0, kind: p.request.status === null ? "no answer" : "request", secondsAgo: secondsAgo(p) })) } : {}
  };
}
function buildInfo(config) {
  const env = config.environment === "staging" ? "staging" : config.environment === "production" ? "prod" : config.environment === "development" ? "dev" : void 0;
  if (!config.build.version && !env) return null;
  return { ...config.build.version ? { commit: config.build.version } : {}, ...env ? { env } : {} };
}
function read2() {
  try {
    return localStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}
function write2(v) {
  try {
    if (v === null) localStorage.removeItem(ACCESS_KEY);
    else localStorage.setItem(ACCESS_KEY, v);
  } catch {
  }
}
async function allowed(access) {
  var _a;
  if (access.mode === "open") return true;
  const flag = (_a = new URLSearchParams(location.search).get(access.param)) == null ? void 0 : _a.toLowerCase();
  if (flag === "off" || flag === "0" || flag === "false") {
    write2(null);
    return false;
  }
  const want = access.mode === "passcode" ? access.passcodeHash ?? "" : "on";
  if (!want) return false;
  if (read2() === want) return true;
  if (flag === void 0 || !["", "on", "1", "true"].includes(flag)) return false;
  if (access.mode === "url-flag") {
    write2(want);
    return true;
  }
  const typed = window.prompt("Passcode for the feedback toolbar");
  if (!typed) return false;
  if (await hashPasscode(typed.trim()) !== want) {
    window.alert("That passcode is not right.");
    return false;
  }
  write2(want);
  return true;
}

// packages/toolbar/src/index.ts
var INSTANCE = "__agenticUIToolbar";
function init(options = {}) {
  var _a;
  const g = globalThis;
  (_a = g[INSTANCE]) == null ? void 0 : _a.destroy();
  if (typeof document === "undefined") {
    return { annotations: [], isAnnotating: () => false, setAnnotating: () => {
    }, notify: () => {
    }, send: async () => {
    }, setTeamNotes: () => {
    }, openTeamNote: () => {
    }, openNote: () => {
    }, setFlow: () => {
    }, setFlowCounts: () => {
    }, flowStopped: () => {
    }, addNotes: () => {
    }, destroy: () => {
    } };
  }
  const toolbar = new Toolbar(options);
  g[INSTANCE] = toolbar;
  return toolbar;
}
export {
  ANNOTATION_COLORS,
  DEFAULT_ANNOTATION_COLOR,
  DEFAULT_SHORTCUT,
  MARKER_ATTRIBUTE,
  MARKER_VERSION,
  agentWho,
  allowed,
  defineConfig,
  flowEvents,
  formatBytes,
  formatClock,
  formatShortcut,
  init,
  linkLabel,
  localStorageBackend,
  pageFlow,
  problemComment,
  problemCounts,
  resolveConfig,
  start,
  toolbarOptions,
  unfileWords,
  watchJourney,
  watchProblems
};
