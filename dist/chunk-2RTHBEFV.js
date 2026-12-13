// packages/core/src/privacy.ts
var DEFAULT_IGNORE_ATTRIBUTE = "data-agentic-ui-ignore";
var TEXT_MAX_LENGTH = 120;
var ATTRIBUTE_ALLOWLIST = ["name", "placeholder", "type", "href", "alt", "title"];
function sanitizeUrl(url) {
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch {
    return "";
  }
}
function sanitizeHref(href, base) {
  try {
    const u = new URL(href, base);
    if (u.protocol !== "http:" && u.protocol !== "https:") return void 0;
    return u.pathname;
  } catch {
    return void 0;
  }
}
function isIgnored(el, ignoreAttribute = DEFAULT_IGNORE_ATTRIBUTE) {
  return el.closest(`[${ignoreAttribute}]`) !== null;
}
function isPasswordInput(el) {
  return el.tagName === "INPUT" && el.type === "password";
}
function isPasswordRelated(el) {
  if (isPasswordInput(el)) return true;
  const label = el.closest("label");
  if (!label) return false;
  const forId = label.getAttribute("for");
  if (forId) {
    const target = label.ownerDocument.getElementById(forId);
    if (target && isPasswordInput(target)) return true;
  }
  return label.querySelector('input[type="password"]') !== null;
}
function allowedAttributes(el, base) {
  const out = {};
  for (const name of ATTRIBUTE_ALLOWLIST) {
    const raw = el.getAttribute(name);
    if (raw === null || raw === "") continue;
    if (name === "href") {
      const path = sanitizeHref(raw, base);
      if (path) out.href = path;
    } else {
      out[name] = raw;
    }
  }
  return Object.keys(out).length > 0 ? out : void 0;
}

// packages/core/src/paths.ts
var MARKERS = ["/src/", "/app/", "/pages/", "/components/", "/lib/"];
var HOME = /^(?:\/home\/[^/]+|\/Users\/[^/]+|[A-Za-z]:\/Users\/[^/]+|\/root)$/;
function toProjectPath(source, opts = {}) {
  let p = source.replace(/[?#].*$/, "");
  try {
    p = decodeURIComponent(p);
  } catch {
  }
  p = p.replace(/^turbopack:\/\/\/\[project\]\//, "").replace(/^webpack:\/\/[^/]*\/(\.\/)?/, "").replace(/^file:\/\//, "");
  if (/^https?:\/\//.test(p)) {
    const u = new URL(p);
    if (!opts.origin || u.origin === opts.origin) {
      p = u.pathname.startsWith("/@fs/") ? u.pathname.slice(4) : u.pathname.replace(/^\//, "");
    }
  }
  const absolute = p.startsWith("/") || /^[A-Za-z]:[\\/]/.test(p);
  if (!absolute) return p;
  const norm = p.replace(/\\/g, "/");
  if (opts.projectRoot) {
    const root = opts.projectRoot.replace(/\\/g, "/").replace(/\/$/, "") + "/";
    if (norm.startsWith(root)) return norm.slice(root.length);
  }
  const nm = norm.lastIndexOf("/node_modules/");
  if (nm >= 0) return norm.slice(nm + 1);
  const src = norm.lastIndexOf("/src/");
  if (src >= 0) return norm.slice(src + 1);
  const cuts = MARKERS.map((m) => norm.lastIndexOf(m)).filter((i) => i >= 0 && !HOME.test(norm.slice(0, i)));
  return cuts.length > 0 ? norm.slice(Math.min(...cuts) + 1) : norm;
}
function isLibraryPath(path) {
  return /(^|\/)node_modules\//.test(path) || /(^|\/)\.vite\/deps\//.test(path) || path.startsWith("[turbopack]") || path.startsWith("[externals]") || path.startsWith("(webpack)") || /^webpack\/(runtime|bootstrap)/.test(path);
}

// packages/core/src/adapters.ts
var DEFAULT_ADAPTER_TIMEOUT_MS = 500;
function withTimeout(promise, ms2) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms2);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      }
    );
  });
}
function mergeComponentInfo(results) {
  var _a, _b, _c;
  const present = results.filter((r) => r != null);
  const withHierarchy = present.find((r) => r.hierarchy && r.hierarchy.length > 0);
  const withName = present.find((r) => r.name);
  const source = (_a = present.find((r) => r.source)) == null ? void 0 : _a.source;
  const callSite = (_b = present.find((r) => r.callSite)) == null ? void 0 : _b.callSite;
  const hierarchy = (withHierarchy == null ? void 0 : withHierarchy.hierarchy) ?? [];
  const name = (withName == null ? void 0 : withName.name) ?? hierarchy[hierarchy.length - 1];
  if (!name && !source && !callSite) return void 0;
  const framework = (withHierarchy == null ? void 0 : withHierarchy.framework) ?? (withName == null ? void 0 : withName.framework) ?? ((_c = present.find((r) => r.framework)) == null ? void 0 : _c.framework) ?? "unknown";
  const info = { framework, name: name ?? "Unknown", hierarchy };
  if (source) info.source = source;
  if (callSite) info.callSite = callSite;
  const environment = (withHierarchy == null ? void 0 : withHierarchy.environment) ?? (withName == null ? void 0 : withName.environment);
  if (environment) info.environment = environment;
  return info;
}
var AdapterRegistry = class {
  constructor(adapters, timeoutMs = DEFAULT_ADAPTER_TIMEOUT_MS) {
    this.adapters = adapters;
    this.timeoutMs = timeoutMs;
  }
  adapters;
  timeoutMs;
  detected = /* @__PURE__ */ new Set();
  /** detect() is re-checked at capture time until it returns true, so late-loading frameworks are picked up. */
  active() {
    return this.adapters.filter((a) => {
      if (this.detected.has(a)) return true;
      let ok = false;
      try {
        ok = a.detect();
      } catch {
        ok = false;
      }
      if (ok) this.detected.add(a);
      return ok;
    });
  }
  async resolve(el) {
    const results = await Promise.all(
      this.active().map(
        (a) => withTimeout(Promise.resolve().then(() => a.resolve(el)), this.timeoutMs)
      )
    );
    return mergeComponentInfo(results);
  }
  /** Lets active adapters warm their caches. Never throws. */
  async prepare() {
    await Promise.all(this.active().map((a) => Promise.resolve().then(() => {
      var _a;
      return (_a = a.prepare) == null ? void 0 : _a.call(a);
    }).catch(() => {
    })));
  }
  route() {
    var _a;
    for (const a of this.active()) {
      try {
        const r = (_a = a.route) == null ? void 0 : _a.call(a);
        if (r) return r;
      } catch {
      }
    }
    return void 0;
  }
};

// packages/core/src/classnames.ts
var GENERATOR_PATTERNS = [
  /^sc-/,
  // styled-components component id
  /^css-[a-z0-9]+(-[\w-]+)?$/i,
  // Emotion: css-1x2y3z or css-1x2y3z-Label
  /^_[\w-]+_[a-z0-9]{5,}(_\d+)?$/i,
  // Vite CSS Modules: _button_1x2y3_4
  /__[a-z0-9_-]{5,}$/i
  // Next.js / css-loader CSS Modules: Button_primary__a1B2c
];
function hasHashSegment(cls) {
  const segments = cls.split(/[-_]/);
  const last = segments[segments.length - 1] ?? "";
  return /^[a-z0-9]{5,}$/i.test(last) && /[a-z]/i.test(last) && /\d/.test(last);
}
function isHashedClass(cls) {
  return GENERATOR_PATTERNS.some((re) => re.test(cls)) || hasHashSegment(cls);
}
function stableClassNames(el) {
  return Array.from(el.classList).filter((c) => c.length > 0 && !isHashedClass(c));
}

// packages/core/src/anchors.ts
var SKIP_TEXT_TAGS = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "INPUT", "TEXTAREA", "SELECT"]);
function visibleText(el, ignoreAttribute = DEFAULT_IGNORE_ATTRIBUTE) {
  const parts = [];
  let length = 0;
  const walk = (node) => {
    if (length > TEXT_MAX_LENGTH) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const t = node.textContent ?? "";
      parts.push(t);
      length += t.length;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const child = node;
    if (SKIP_TEXT_TAGS.has(child.tagName)) return;
    if (child.hasAttribute(ignoreAttribute)) return;
    if (child.getAttribute("aria-hidden") === "true") return;
    for (const c of Array.from(child.childNodes)) walk(c);
  };
  walk(el);
  return parts.join(" ").replace(/\s+/g, " ").trim().slice(0, TEXT_MAX_LENGTH);
}
function buildAnchors(el, ignoreAttribute = DEFAULT_IGNORE_ATTRIBUTE) {
  const anchors = {};
  if (!isPasswordRelated(el)) {
    const text = visibleText(el, ignoreAttribute);
    if (text) anchors.text = text;
  }
  const testId = el.getAttribute("data-testid");
  if (testId) anchors.testId = testId;
  const ariaLabel = el.getAttribute("aria-label");
  if (ariaLabel) anchors.ariaLabel = ariaLabel;
  const role = el.getAttribute("role");
  if (role) anchors.role = role;
  const classNames = stableClassNames(el);
  if (classNames.length > 0) anchors.classNames = classNames;
  const attributes = allowedAttributes(el, el.ownerDocument.baseURI);
  if (attributes) anchors.attributes = attributes;
  return anchors;
}

// packages/core/src/selector.ts
function cssEscape(value) {
  var _a;
  const native = (_a = globalThis.CSS) == null ? void 0 : _a.escape;
  if (native) return native(value);
  return value.replace(/[^a-zA-Z0-9_\u00A0-\uFFFF-]/g, (ch) => `\\${ch}`).replace(/^(\d)/, "\\3$1 ").replace(/^-(\d)/, "-\\3$1 ");
}
function attrValue(value) {
  return `"${value.replace(/["\\]/g, "\\$&")}"`;
}
function isStableId(id) {
  if (/^:.*:$/.test(id) || /^«.*»$/.test(id)) return false;
  if (/^\d/.test(id)) return false;
  return !isHashedClass(id);
}
function queryRoot(el) {
  const root = el.getRootNode();
  return root instanceof ShadowRoot ? root : el.ownerDocument;
}
function matchesOnly(selector, root, el) {
  try {
    const found = root.querySelectorAll(selector);
    return found.length === 1 && found[0] === el;
  } catch {
    return false;
  }
}
function ownSelector(el, root) {
  const tag = el.tagName.toLowerCase();
  const candidates = [];
  const testId = el.getAttribute("data-testid");
  if (testId) candidates.push(`[data-testid=${attrValue(testId)}]`);
  if (el.id && isStableId(el.id)) candidates.push(`#${cssEscape(el.id)}`);
  const aria = el.getAttribute("aria-label");
  if (aria) candidates.push(`${tag}[aria-label=${attrValue(aria)}]`);
  const name = el.getAttribute("name");
  if (name) candidates.push(`${tag}[name=${attrValue(name)}]`);
  return candidates.find((c) => matchesOnly(c, root, el));
}
function stepSelector(el) {
  const tag = el.tagName.toLowerCase();
  const classes = stableClassNames(el).slice(0, 2).map((c) => `.${cssEscape(c)}`).join("");
  const base = tag + classes;
  const parent = el.parentElement;
  if (!parent) return base;
  const same = Array.from(parent.children).filter((c) => c.matches(base));
  if (same.length <= 1) return base;
  const sameTag = Array.from(parent.children).filter((c) => c.tagName === el.tagName);
  return `${base}:nth-of-type(${sameTag.indexOf(el) + 1})`;
}
function buildSelector(el) {
  const root = queryRoot(el);
  const own = ownSelector(el, root);
  if (own) return own;
  const parts = [];
  let cur = el;
  while (cur) {
    if (cur !== el) {
      const anchor = ownSelector(cur, root);
      if (anchor) {
        parts.unshift(anchor);
        break;
      }
    }
    parts.unshift(stepSelector(cur));
    const candidate = parts.join(" > ");
    if (!candidate.includes(":nth-of-type(") && matchesOnly(candidate, root, el)) return candidate;
    cur = cur.parentElement;
  }
  return parts.join(" > ");
}

// packages/core/src/capture.ts
var AREA_MAX_ELEMENTS = 20;
var SELECTED_TEXT_MAX_LENGTH = 500;
var DEFAULT_STYLE_PROPERTIES = [
  "display",
  "position",
  "width",
  "height",
  "margin",
  "padding",
  "gap",
  "flex-direction",
  "justify-content",
  "align-items",
  "color",
  "background-color",
  "font-size",
  "font-weight",
  "border-radius"
];
function toRect(r) {
  return { x: r.x, y: r.y, width: r.width, height: r.height };
}
function capturable(el, opts) {
  var _a;
  if ((_a = opts.exclude) == null ? void 0 : _a.call(opts, el)) return false;
  if (isIgnored(el, opts.ignoreAttribute ?? DEFAULT_IGNORE_ATTRIBUTE)) return false;
  return !isPasswordRelated(el);
}
function computedStyles(el, props) {
  const view = el.ownerDocument.defaultView;
  if (!view || props.length === 0) return void 0;
  const cs = view.getComputedStyle(el);
  const out = {};
  for (const p of props) {
    const v = cs.getPropertyValue(p);
    if (v) out[p] = v;
  }
  return Object.keys(out).length > 0 ? out : void 0;
}
async function captureElement(el, opts = {}) {
  var _a;
  if (!capturable(el, opts)) return null;
  const info = {
    selector: buildSelector(el),
    tag: el.tagName.toLowerCase(),
    rect: toRect(el.getBoundingClientRect()),
    anchors: buildAnchors(el, opts.ignoreAttribute)
  };
  const styles = computedStyles(el, opts.styleProperties ?? DEFAULT_STYLE_PROPERTIES);
  if (styles) info.styles = styles;
  const component = await ((_a = opts.registry) == null ? void 0 : _a.resolve(el));
  if (component) info.component = component;
  const root = el.getRootNode();
  if (root instanceof ShadowRoot) info.shadowHost = buildSelector(root.host);
  return info;
}
async function textTarget(range, opts = {}) {
  const text = range.toString().replace(/\s+/g, " ").trim().slice(0, SELECTED_TEXT_MAX_LENGTH);
  if (!text) return null;
  const common = range.commonAncestorContainer;
  const el = common.nodeType === Node.ELEMENT_NODE ? common : common.parentElement;
  if (!el) return null;
  const element = await captureElement(el, opts);
  return element ? { kind: "text", text, element } : null;
}
function inside(r, area) {
  return r.width > 0 && r.height > 0 && r.x >= area.x && r.y >= area.y && r.x + r.width <= area.x + area.width && r.y + r.height <= area.y + area.height;
}
async function areaTarget(rect, doc = document, opts = {}) {
  const found = [];
  let omitted = 0;
  const visit = (el) => {
    if (!capturable(el, opts)) return;
    if (inside(toRect(el.getBoundingClientRect()), rect)) {
      if (found.length < AREA_MAX_ELEMENTS) found.push(el);
      else omitted++;
      return;
    }
    for (const child of Array.from(el.children)) visit(child);
  };
  if (doc.body) visit(doc.body);
  const elements = (await Promise.all(found.map((el) => captureElement(el, opts)))).filter(
    (e) => e !== null
  );
  const target = { kind: "area", rect: { ...rect }, elements };
  if (omitted > 0) target.omitted = omitted;
  return target;
}
function pageInfo(win = window, registry) {
  var _a;
  const info = {
    url: sanitizeUrl(win.location.href),
    title: win.document.title,
    viewport: { width: win.innerWidth, height: win.innerHeight, dpr: win.devicePixelRatio || 1 },
    colorScheme: ((_a = win.matchMedia) == null ? void 0 : _a.call(win, "(prefers-color-scheme: dark)").matches) ? "dark" : "light"
  };
  const route = registry == null ? void 0 : registry.route();
  if (route) info.route = route;
  const hash = hashRoute(win.location.hash);
  if (hash) info.hashRoute = hash;
  return info;
}
function hashRoute(hash) {
  return /^#!?\//.test(hash) ? hash.split("?")[0].replace(/\/+$/, "") || "#" : "";
}
function onPage(a, href, opts = {}) {
  var _a;
  let at, here;
  try {
    at = new URL(a.page.url);
    here = new URL(href);
  } catch {
    return true;
  }
  const path = (u) => u.pathname.replace(/\/+$/, "");
  if (!opts.anyOrigin && at.origin !== here.origin || path(at) !== path(here)) return false;
  if (a.page.hashRoute !== void 0 && a.page.hashRoute !== hashRoute(here.hash)) return false;
  const kept = (_a = a.details) == null ? void 0 : _a.query;
  if (kept) {
    for (const [k, v] of Object.entries(kept)) if (here.searchParams.get(k) !== v) return false;
  }
  return true;
}
function uuid() {
  const c = globalThis.crypto;
  if (typeof (c == null ? void 0 : c.randomUUID) === "function") return c.randomUUID();
  const b = new Uint8Array(16);
  c.getRandomValues(b);
  b[6] = (b[6] ?? 0) & 15 | 64;
  b[8] = (b[8] ?? 0) & 63 | 128;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function createAnnotation(input) {
  const a = {
    schemaVersion: 1,
    id: uuid(),
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    comment: input.comment,
    status: "draft",
    page: input.page,
    target: input.target
  };
  if (input.build) a.build = input.build;
  if (input.extensions) a.extensions = input.extensions;
  return a;
}

// packages/core/src/config.ts
function filedLinks(a) {
  var _a;
  const links = (_a = a.extensions) == null ? void 0 : _a.links;
  return links && typeof links === "object" ? links : {};
}
function filedUnlinked(a) {
  var _a;
  const f = (_a = a.extensions) == null ? void 0 : _a.filed;
  return Array.isArray(f) ? f.filter((x) => typeof x === "string") : [];
}
function filedToDelete(deleting, all2, handlerName) {
  const ids = new Set(deleting.map((a) => a.id));
  return deleting.filter((a) => {
    var _a;
    const link = filedLinks(a)[handlerName];
    if (!link || a.flow || ((_a = a.extensions) == null ? void 0 : _a.picked)) return false;
    return !all2.some((o) => !ids.has(o.id) && filedLinks(o)[handlerName] === link);
  });
}
function isUnsent(a, handler) {
  if (a.flow && (handler == null ? void 0 : handler.files)) return false;
  const draft = a.status === "draft" && Object.keys(filedLinks(a)).length === 0 && filedUnlinked(a).length === 0;
  if (!handler || !(handler.files || handler.twoWay)) return draft;
  return !(a.sentTo ?? []).includes(handler.name) && !filedLinks(a)[handler.name];
}
function applyResult(a, handler, r) {
  if (!r.ok) return a;
  const next = { ...a, sentTo: [.../* @__PURE__ */ new Set([...a.sentTo ?? [], handler.name])] };
  if (handler.twoWay) next.status = "pending";
  if (r.extensions || r.link) {
    next.extensions = { ...a.extensions, ...r.extensions };
    if (r.link) next.extensions.links = { ...filedLinks(a), [handler.name]: r.link };
  }
  if (r.filed && !r.link) next.extensions = { ...next.extensions, filed: [.../* @__PURE__ */ new Set([...filedUnlinked(a), handler.name])] };
  return next;
}

// packages/core/src/details.ts
var ago = (s) => s < 60 ? `${Math.round(s)} s ago` : `${Math.round(s / 60)} min ago`;
var rate = (v, good, poor) => v <= good ? "good" : v <= poor ? "needs work" : "poor";
var ms = (v) => v >= 1e3 ? `${(v / 1e3).toFixed(1)} s` : `${Math.round(v)} ms`;
function detailLines(d) {
  var _a, _b;
  if (!d) return [];
  const out = [];
  if (d.browser) out.push(`Browser: ${d.browser.name} ${d.browser.version} on ${d.browser.os}`);
  if (d.display) {
    const x = d.display;
    out.push(`Display: ${x.zoom && x.zoom !== 1 ? `zoom ${Math.round(x.zoom * 100)}% \xB7 ` : ""}window ${x.window.width}\xD7${x.window.height} \xB7 screen ${x.screen.width}\xD7${x.screen.height} @${x.dpr}x \xB7 ${x.touch ? "touch, " : ""}${x.orientation}`);
  }
  if (d.locale) out.push(`Language: ${d.locale.language} \xB7 ${d.locale.timeZone} (${d.locale.utcOffset})`);
  if (d.preferences) {
    const p = d.preferences;
    const on = [p.darkMode && "dark mode", p.reducedMotion && "reduced motion", p.highContrast && "high contrast", p.forcedColors && "forced colors"].filter(Boolean);
    out.push(`Settings: ${on.length ? on.join(", ") : "light mode, no accessibility settings"}`);
  }
  if (d.network) {
    const n = d.network;
    out.push(`Network: ${n.online ? "online" : "offline"}${n.type ? ` \xB7 ${n.type}` : ""}${n.downlinkMbps !== void 0 ? ` \xB7 ~${n.downlinkMbps} Mbps` : ""}${n.rttMs !== void 0 ? ` \xB7 ${n.rttMs} ms latency` : ""}${n.saveData ? " \xB7 data saver on" : ""}`);
  }
  if (d.scroll) out.push(`Scrolled: ${d.scroll.y} px of ${d.scroll.height} (${d.scroll.percent}%)`);
  if ((_a = d.journey) == null ? void 0 : _a.length) out.push(`Pages before: ${d.journey.join(" \u2192 ")}`);
  if (d.requests) {
    out.push(d.requests.length ? `Failed requests: ${d.requests.map((r) => `${r.url} \u2192 ${r.status} (${r.kind}, ${ago(r.secondsAgo)})`).join("; ")}` : "Failed requests: none");
  }
  if (d.errors) {
    out.push(d.errors.length ? `Errors: ${d.errors.map((e2) => `${e2.message}${e2.source ? ` (${e2.source})` : ""}${e2.count > 1 ? ` \xD7${e2.count}` : ""}, ${ago(e2.secondsAgo)}`).join("; ")}` : "Errors: none since the toolbar opened");
  }
  if (d.performance) {
    const p = d.performance;
    const parts = [
      p.loadMs !== void 0 && `loaded in ${ms(p.loadMs)}`,
      p.lcpMs !== void 0 && `LCP ${ms(p.lcpMs)} (${rate(p.lcpMs, 2500, 4e3)})`,
      p.cls !== void 0 && `layout shift ${p.cls.toFixed(2)} (${rate(p.cls, 0.1, 0.25)})`,
      p.inpMs !== void 0 && `INP ${ms(p.inpMs)} (${rate(p.inpMs, 200, 500)})`
    ].filter(Boolean);
    if (parts.length) out.push(`Speed: ${parts.join(" \xB7 ")}`);
  }
  const e = d.element;
  if ((e == null ? void 0 : e.context) && (e.context.sections.length || e.context.heading)) {
    out.push(`Located: ${[...e.context.sections.map((s) => `in ${s}`), e.context.heading && `under heading "${e.context.heading}"`].filter(Boolean).join(", ")}`);
  }
  if ((_b = e == null ? void 0 : e.state) == null ? void 0 : _b.length) out.push(`State: ${e.state.join(", ")}`);
  if (e == null ? void 0 : e.accessibility) {
    const a = e.accessibility;
    const contrast = a.contrast !== void 0 ? `contrast ${a.contrast.toFixed(1)}:1${a.contrastNeeded ? a.contrast >= a.contrastNeeded ? " (passes AA)" : ` (fails AA, needs ${a.contrastNeeded}:1)` : ""}` : void 0;
    const parts = [a.role && `role ${a.role}`, a.name ? `name "${a.name}"` : "no accessible name", contrast].filter(Boolean);
    out.push(`Accessibility: ${parts.join(" \xB7 ")}`);
  }
  if (e == null ? void 0 : e.image) {
    const i = e.image;
    const factor = i.shown.width ? i.natural.width / i.shown.width : 0;
    const verdict = factor >= 2 ? ` (${factor.toFixed(1)}\xD7 larger than needed)` : factor && factor < 1 ? " (smaller than shown: blurry)" : "";
    out.push(`Image: shown ${i.shown.width}\xD7${i.shown.height} from a ${i.natural.width}\xD7${i.natural.height} file${verdict}${i.src ? ` \xB7 ${i.src}` : ""}`);
  }
  if (e == null ? void 0 : e.link) out.push(`Link: goes to ${e.link}`);
  if (e == null ? void 0 : e.font) out.push(`Font: ${e.font.family}${e.font.status === "failed" ? " didn't load; a fallback font is shown" : e.font.status === "system" ? " (system font)" : ""}`);
  if (d.query && Object.keys(d.query).length) out.push(`URL parameters: ${Object.entries(d.query).map(([k, v]) => `${k}=${v}`).join("&")}`);
  for (const [k, v] of Object.entries(d.pageValues ?? {})) out.push(`${k}: ${v}`);
  if (e == null ? void 0 : e.html) out.push(`HTML: ${e.html}`);
  return out;
}

// packages/core/src/report.ts
var DEFAULT_RULES = {
  severities: [
    { name: "Critical", definition: "Blocks a main task (sign-in, checkout, saving) or loses data, with no workaround.", trackers: { jira: "Highest", "azure-devops": "1 - Critical", linear: "1", github: "severity: critical", gitlab: "severity::critical" } },
    { name: "High", definition: "A feature is broken or wrong, but there is a workaround.", trackers: { jira: "High", "azure-devops": "2 - High", linear: "2", github: "severity: high", gitlab: "severity::high" } },
    { name: "Minor", definition: "Works, but looks or reads wrong: layout, spacing, wording.", trackers: { jira: "Medium", "azure-devops": "3 - Medium", linear: "3", github: "severity: minor", gitlab: "severity::minor" } },
    { name: "Trivial", definition: "Polish that few people would notice.", trackers: { jira: "Low", "azure-devops": "4 - Low", linear: "4", github: "severity: trivial", gitlab: "severity::trivial" } }
  ],
  types: ["Visual", "Functional", "Content", "Accessibility", "Performance"],
  titleFormat: "{summary}",
  required: [],
  language: "",
  improveEvery: false
};
var SECTION_LABEL = { expected: "Expected", actual: "Actual", steps: "Steps", severity: "Severity" };
function missingSections(report, rules) {
  return (rules.required ?? []).filter((s) => {
    const v = report == null ? void 0 : report[s];
    return Array.isArray(v) ? v.length === 0 : !String(v ?? "").trim();
  }).map((s) => SECTION_LABEL[s]);
}
function emptyReport(r) {
  var _a, _b, _c, _d, _e;
  if (!r) return true;
  return !((_a = r.title) == null ? void 0 : _a.trim()) && !((_b = r.summary) == null ? void 0 : _b.trim()) && !((_c = r.expected) == null ? void 0 : _c.trim()) && !((_d = r.actual) == null ? void 0 : _d.trim()) && !((_e = r.steps) == null ? void 0 : _e.length) && !r.severity && !r.type;
}
function componentOf(a) {
  var _a;
  const t = a.target;
  const el = t.kind === "text" ? t.element : t.elements[0];
  return ((_a = el == null ? void 0 : el.component) == null ? void 0 : _a.name) ?? ((el == null ? void 0 : el.anchors.text) ? `"${el.anchors.text.slice(0, 40)}"` : el ? `<${el.tag}>` : "");
}
function applyRules(a, report, rules, o = {}) {
  const r = { ...report };
  const sev = r.severity ? rules.severities.find((s) => s.name.toLowerCase() === r.severity.trim().toLowerCase()) : void 0;
  if (r.severity && !sev) {
    delete r.severity;
    delete r.severityReason;
  }
  if (sev) {
    r.severity = sev.name;
    if (sev.trackers && Object.keys(sev.trackers).length) r.trackers = { ...sev.trackers };
    else delete r.trackers;
  } else delete r.trackers;
  if (r.type) r.type = rules.types.find((t) => t.toLowerCase() === r.type.trim().toLowerCase()) ?? r.type.trim();
  const summary = (r.title ?? (o.formatTitle === false ? "" : r.summary) ?? "").trim();
  if (o.formatTitle === false) {
  } else if (summary && rules.titleFormat && rules.titleFormat !== "{summary}") {
    let path = a.page.route ?? "";
    if (!path) {
      try {
        path = new URL(a.page.url).pathname;
      } catch {
      }
    }
    const filled = rules.titleFormat.replace(/\{summary\}/g, summary).replace(/\{component\}/g, componentOf(a)).replace(/\{page\}/g, path).replace(/\{severity\}/g, r.severity ?? "").replace(/\{type\}/g, r.type ?? "").replace(/\[\s*\]|\(\s*\)/g, "").replace(/\s{2,}/g, " ").replace(/^[\s:·|-]+|[\s:·|-]+$/g, "");
    if (filled) r.title = filled;
  } else if (summary) r.title = summary;
  for (const k of ["title", "summary", "expected", "actual", "severityReason", "type", "language"]) {
    if (typeof r[k] === "string" && !r[k].trim()) delete r[k];
  }
  if (r.steps) {
    r.steps = r.steps.map((s) => s.trim()).filter(Boolean);
    if (!r.steps.length) delete r.steps;
  }
  return r;
}
function severityLabel(r) {
  return [r == null ? void 0 : r.severity, r == null ? void 0 : r.type].filter(Boolean).join(" \xB7 ");
}
function reportLines(r) {
  var _a;
  if (!r) return [];
  const flat = (s) => s.replace(/\s*\n\s*/g, " ").trim();
  const out = [];
  if (r.expected) out.push(`Expected: ${flat(r.expected)}`);
  if (r.actual) out.push(`Actual: ${flat(r.actual)}`);
  if ((_a = r.steps) == null ? void 0 : _a.length) out.push("Steps:", ...r.steps.map((s, i) => `- ${i + 1}. ${flat(s)}`));
  const sev = severityLabel(r);
  if (sev) out.push(`Severity: ${sev}${r.severityReason ? ` (${flat(r.severityReason)})` : ""}`);
  if (r.clarified) out.push(`Clarified: ${flat(r.clarified.question)} ${flat(r.clarified.answer)}`);
  return out;
}

// packages/core/src/markdown.ts
function loc(s) {
  return [s.file, s.line, s.line !== void 0 ? s.column : void 0].filter((p) => p !== void 0).join(":");
}
function describe(el) {
  const text = el.anchors.text ? `"${truncate(el.anchors.text, 40)}" ` : "";
  const what = `${text}${el.tag}`;
  return el.component ? `${el.component.name}: ${what}` : what;
}
function clockOf(ms2) {
  const s = Math.round(ms2 / 1e3);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function truncate(s, n) {
  return s.length > n ? `${s.slice(0, n - 1)}\u2026` : s;
}
function elementLines(el) {
  var _a;
  const lines = [`Element: ${el.shadowHost ? `${el.shadowHost} >>> ` : ""}${el.selector}`];
  const c = el.component;
  if (c) {
    if (c.hierarchy.length > 0) lines.push(`Component: ${c.hierarchy.join(" > ")}`);
    if (c.callSite) lines.push(`Call site: ${loc(c.callSite)}`);
    if (c.source) lines.push(`Component source: ${loc(c.source)}`);
    if (c.environment === "server") lines.push(`Note: ${c.name} is a React Server Component.`);
  }
  if (!(c == null ? void 0 : c.source) && !(c == null ? void 0 : c.callSite)) {
    const a = el.anchors;
    const hints = [
      a.testId && `data-testid="${a.testId}"`,
      a.ariaLabel && `aria-label="${a.ariaLabel}"`,
      a.text && `text "${truncate(a.text, 60)}"`,
      ((_a = a.classNames) == null ? void 0 : _a.length) && `classes ${a.classNames.join(" ")}`
    ].filter(Boolean);
    if (hints.length > 0) lines.push(`Search for: ${hints.join(", ")}`);
  }
  return lines;
}
function title(a) {
  var _a;
  if ((_a = a.extensions) == null ? void 0 : _a.flow) return "Recorded flow";
  const t = a.target;
  switch (t.kind) {
    case "element":
      return t.elements.length === 1 && t.elements[0] ? describe(t.elements[0]) : `${t.elements.length} elements`;
    case "text":
      return `Text "${truncate(t.text, 40)}"${t.element.component ? ` in ${t.element.component.name}` : ""}`;
    case "area":
      return `Area with ${t.elements.length + (t.omitted ?? 0)} elements`;
  }
}
function ticketLine(a, key) {
  var _a;
  const url = filedLinks(a)[String(((_a = a.extensions) == null ? void 0 : _a.pickedFrom) ?? "")];
  return `Ticket: ${key}${url ? ` (${url})` : ""}`;
}
function annotationToMarkdown(a, index) {
  var _a, _b, _c, _d;
  const p = a.page;
  const lines = [
    `### ${index}. ${title(a)}`,
    `ID: ${a.id}`,
    `Comment: ${a.comment}`,
    // A teammate's tracker issue the user picked and sent on: the agent can read or update it.
    ...typeof ((_a = a.extensions) == null ? void 0 : _a.picked) === "string" ? [ticketLine(a, a.extensions.picked)] : [],
    // The ticket fields the tester confirmed (Improve or the form), after their own words.
    ...((_b = a.report) == null ? void 0 : _b.summary) ? [`Summary: ${a.report.summary}`] : [],
    ...reportLines(a.report),
    `Page: ${p.url}${p.route ? ` (route ${p.route})` : ""} (${p.viewport.width}x${p.viewport.height})`
  ];
  const t = a.target;
  if (t.kind === "text") {
    lines.push(`Selected text: "${t.text}"`, ...elementLines(t.element));
  } else {
    if (t.kind === "area" && !((_c = a.extensions) == null ? void 0 : _c.flow)) {
      const r = t.rect;
      lines.push(`Area: ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.x)},${Math.round(r.y)}`);
    }
    const multi = t.elements.length > 1;
    t.elements.forEach((el, i) => {
      if (multi) lines.push("", `${i + 1}) ${describe(el)}`);
      lines.push(...elementLines(el));
    });
    if (t.kind === "area" && t.omitted) lines.push(`(${t.omitted} more elements not listed)`);
  }
  if (a.flow) lines.push(`Flow step: ${a.flow.step} of recorded flow flow-${a.flow.id}, ${clockOf(a.flow.t)} into the recording`);
  const details = detailLines(a.details);
  if (details.length) lines.push("Details:", ...details.map((l) => `- ${l}`));
  if ((_d = a.thread) == null ? void 0 : _d.length) {
    lines.push("Follow-ups (oldest first):", ...a.thread.map((m) => `- ${m.from === "developer" ? "Developer" : "You"}: ${m.text.replace(/\s*\n\s*/g, " ")}`));
  }
  return lines.join("\n");
}
function toMarkdown(batch) {
  const header = `## UI annotations (${batch.length})`;
  return [header, ...batch.map((a, i) => annotationToMarkdown(a, i + 1))].join("\n\n") + "\n";
}

// packages/core/src/relocate.ts
function all(root, selector) {
  try {
    return Array.from(root.querySelectorAll(selector));
  } catch {
    return [];
  }
}
var loose = (t) => t.replace(/\d+([.,]\d+)*/g, "#").replace(/\s+/g, " ").trim().toLowerCase();
function agrees(e, info, exact) {
  const a = info.anchors;
  if (a.testId) {
    if (e.getAttribute("data-testid") !== a.testId) return false;
  } else if (e.tagName.toLowerCase() !== info.tag.toLowerCase()) return false;
  if (a.ariaLabel && e.getAttribute("aria-label") !== a.ariaLabel) return false;
  if (a.text) {
    const text = visibleText(e);
    if (exact ? text !== a.text : loose(text) !== loose(a.text)) return false;
  }
  return true;
}
function relocate(info, doc = document) {
  var _a;
  let root = doc;
  if (info.shadowHost) {
    const host = all(doc, info.shadowHost);
    const shadow = host.length === 1 ? (_a = host[0]) == null ? void 0 : _a.shadowRoot : null;
    if (!shadow) return null;
    root = shadow;
  }
  const a = info.anchors;
  const one = (found) => found.length === 1 ? found[0] : null;
  const byTestId = a.testId ? one(all(root, `[data-testid=${attrValue(a.testId)}]`)) : null;
  if (byTestId) return byTestId;
  const bySelector = one(all(root, info.selector));
  if (bySelector && agrees(bySelector, info, true)) return bySelector;
  const strategies = [
    () => a.ariaLabel ? all(root, `[aria-label=${attrValue(a.ariaLabel)}]`).filter(
      (e) => (!a.role || e.getAttribute("role") === a.role) && agrees(e, info, false)
    ) : [],
    () => a.text ? all(root, info.tag).filter((e) => visibleText(e) === a.text && agrees(e, info, true)) : []
  ];
  for (const strategy of strategies) {
    const found = one(strategy());
    if (found) return found;
  }
  return bySelector && agrees(bySelector, info, false) ? bySelector : null;
}

// packages/core/src/textrange.ts
var SKIP = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
function findText(root, text) {
  const needle = text.replace(/\s+/g, " ").trim();
  if (!needle) return null;
  let hay = "";
  const from = [];
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => n.parentElement && SKIP.has(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const s = n.data;
    for (let i = 0; i < s.length; i++) {
      const space = /\s/.test(s[i]);
      if (space && (hay.length === 0 || hay.endsWith(" "))) continue;
      hay += space ? " " : s[i];
      from.push({ node: n, offset: i });
    }
  }
  const at = hay.indexOf(needle);
  if (at < 0) return null;
  const start = from[at], end = from[at + needle.length - 1];
  const range = doc.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset + 1);
  return range;
}

// packages/core/src/setup.ts
async function browserInfo() {
  const data = navigator.userAgentData;
  if (data == null ? void 0 : data.getHighEntropyValues) {
    const v = await data.getHighEntropyValues(["platformVersion", "fullVersionList"]);
    const brands = (v.fullVersionList ?? data.brands ?? []).filter((b) => !/not.?a.?brand/i.test(b.brand));
    const pick = brands.find((b) => !/^(chromium|google chrome)$/i.test(b.brand)) ?? brands.find((b) => /google chrome/i.test(b.brand)) ?? brands[0];
    const name2 = (pick == null ? void 0 : pick.brand.replace(/^Google /, "")) ?? "Chromium";
    return { name: name2, version: (pick == null ? void 0 : pick.version.split(".")[0]) ?? "", os: osName(v.platform ?? "", v.platformVersion ?? "") };
  }
  const ua = navigator.userAgent;
  const m = /(Edg|OPR|Firefox|CriOS|FxiOS|Chrome|Version)\/(\d+)/.exec(ua);
  const name = { Edg: "Edge", OPR: "Opera", Firefox: "Firefox", FxiOS: "Firefox", CriOS: "Chrome", Chrome: "Chrome", Version: "Safari" }[(m == null ? void 0 : m[1]) ?? "Chrome"] ?? "Browser";
  const ios = /\b(iPhone|iPad|iPod)\b.*?OS (\d+)/.exec(ua);
  const os = ios ? `iOS ${ios[2]}` : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /Linux/.test(ua) ? "Linux" : "unknown OS";
  return { name, version: (m == null ? void 0 : m[2]) ?? "", os };
}
function osName(platform, version) {
  const major = Number(version.split(".")[0]);
  if (platform === "Windows") return major >= 13 ? "Windows 11" : "Windows 10";
  if (platform === "macOS") return major ? `macOS ${major}` : "macOS";
  if (platform === "Chrome OS") return "ChromeOS";
  return [platform, platform === "Android" && major ? major : ""].filter(Boolean).join(" ") || "unknown OS";
}
function displayInfo(zoom) {
  return {
    ...zoom ? { zoom } : {},
    screen: { width: screen.width, height: screen.height },
    window: { width: innerWidth, height: innerHeight },
    dpr: Math.round(devicePixelRatio * 100) / 100,
    touch: matchMedia("(pointer: coarse)").matches,
    orientation: innerHeight >= innerWidth ? "portrait" : "landscape"
  };
}
function localeInfo() {
  const min = -(/* @__PURE__ */ new Date()).getTimezoneOffset();
  const sign = min >= 0 ? "+" : "-";
  const h = Math.floor(Math.abs(min) / 60), m = Math.abs(min) % 60;
  return {
    language: navigator.language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    utcOffset: `UTC${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`
  };
}
function preferencesInfo() {
  const q = (s) => matchMedia(s).matches;
  return {
    darkMode: q("(prefers-color-scheme: dark)"),
    reducedMotion: q("(prefers-reduced-motion: reduce)"),
    highContrast: q("(prefers-contrast: more)"),
    forcedColors: q("(forced-colors: active)")
  };
}
function networkInfo() {
  const c = navigator.connection;
  return {
    online: navigator.onLine,
    ...(c == null ? void 0 : c.effectiveType) ? { type: c.effectiveType } : {},
    ...(c == null ? void 0 : c.downlink) !== void 0 ? { downlinkMbps: c.downlink } : {},
    ...(c == null ? void 0 : c.rtt) !== void 0 ? { rttMs: c.rtt } : {},
    ...(c == null ? void 0 : c.saveData) ? { saveData: true } : {}
  };
}
function scrollInfo() {
  const height = document.documentElement.scrollHeight;
  const max = Math.max(1, height - innerHeight);
  return { y: Math.round(scrollY), height, percent: Math.min(100, Math.round(scrollY / max * 100)) };
}
async function setupDetails() {
  const out = {};
  const safe = (fn) => {
    try {
      return fn();
    } catch {
      return void 0;
    }
  };
  const browser = await browserInfo().catch(() => void 0);
  if (browser) out.browser = browser;
  const parts = { display: safe(() => displayInfo()), locale: safe(localeInfo), preferences: safe(preferencesInfo), network: safe(networkInfo), scroll: safe(scrollInfo) };
  for (const [k, v] of Object.entries(parts)) if (v) out[k] = v;
  return out;
}

// packages/core/src/issue.ts
var ISSUE_TITLE_MAX = 255;
function truncate2(s, n) {
  return s.length > n ? `${s.slice(0, n - 1)}\u2026` : s;
}
function primaryElement(a) {
  return a.target.kind === "text" ? a.target.element : a.target.elements[0];
}
function issueTitle(a) {
  var _a, _b, _c;
  if ((_b = (_a = a.report) == null ? void 0 : _a.title) == null ? void 0 : _b.trim()) return truncate2(a.report.title.replace(/\s+/g, " ").trim(), ISSUE_TITLE_MAX);
  const el = primaryElement(a);
  const text = (el == null ? void 0 : el.anchors.text) ? `"${truncate2(el.anchors.text, 40)}"` : "";
  const what = [(_c = el == null ? void 0 : el.component) == null ? void 0 : _c.name, text].filter(Boolean).join(" ") || (el ? `<${el.tag}>` : a.target.kind);
  const comment = a.comment.replace(/\s+/g, " ").trim();
  return truncate2(`[UI] ${what}: ${truncate2(comment, 120)}`, ISSUE_TITLE_MAX);
}
function notesFromJson(text) {
  try {
    const v = JSON.parse(text);
    return (Array.isArray(v) ? v : [v]).filter((a) => !!a && typeof a === "object" && a.schemaVersion === 1 && !!a.target);
  } catch {
    return [];
  }
}
var MAX_SCREENSHOTS = 5;
function screenshotsOf(a) {
  return [...a.screenshot ? [a.screenshot] : [], ...a.moreScreenshots ?? []];
}
var clock = (ms2) => {
  const s = Math.round(ms2 / 1e3);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
var FLOW_EVENTS_IN_DESCRIPTION = 40;
var KIND = {
  error: { one: "error", many: "errors", tag: "Error" },
  warning: { one: "warning", many: "warnings", tag: "Warning" },
  network: { one: "failed request", many: "failed requests", tag: "Network" }
};
function problemSummary(c) {
  if (!c) return "";
  return ["error", "warning", "network"].filter((k) => c[k] > 0).map((k) => `${c[k]} ${c[k] === 1 ? KIND[k].one : KIND[k].many}`).join(", ");
}
function flowStepLine(a) {
  var _a, _b;
  const what = issueTitle(a).replace(/^\[UI\] /, "");
  let path = "";
  try {
    path = new URL(a.page.url).pathname;
  } catch {
  }
  const shot = a.screenshot ? ` (step-${((_a = a.flow) == null ? void 0 : _a.step) ?? "?"} screenshot)` : "";
  return `${clock(((_b = a.flow) == null ? void 0 : _b.t) ?? 0)} \xB7 ${truncate2(what, 300)}${path ? ` \xB7 ${path}` : ""}${shot}`;
}
function flowEventLine(e) {
  const where = [e.source, e.page].filter(Boolean).join(", ");
  return `${clock(e.t)} \xB7 ${KIND[e.kind].tag}: ${truncate2(e.message, 300)}${where ? ` (${where})` : ""}${e.count > 1 ? ` \xD7${e.count}` : ""}`;
}

// packages/core/src/flow-note.ts
var flowNoteId = (recording) => `flow-${recording}`;
function flowText(f) {
  var _a;
  let path = f.page.url;
  try {
    path = new URL(f.page.url).pathname;
  } catch {
  }
  const lines = [truncate2(f.title.trim() || `Recorded flow on ${path}`, ISSUE_TITLE_MAX)];
  if (f.description.trim()) lines.push("", f.description.trim());
  lines.push("", `Recorded flow${f.durationMs !== void 0 ? `, ${clock(f.durationMs)} long` : ""}, starting on ${f.page.title ? `${f.page.title} \u2013 ` : ""}${f.page.url}${f.env ? ` (${f.env})` : ""}.`);
  const steps = f.steps ?? [];
  if (steps.length) {
    lines.push("", "Steps: notes the developer added while recording. Each is its own annotation, with its element and source:");
    for (const a of steps) lines.push(`${((_a = a.flow) == null ? void 0 : _a.step) ?? "?"}. ${flowStepLine(a).replace(/ \(step-\d+ screenshot\)$/, "")} (annotation ${a.id})`);
  }
  const summary = problemSummary(f.counts);
  if (summary) {
    const events = f.events ?? [];
    lines.push("", `Problems on the page while recording: ${summary}`, ...events.slice(0, FLOW_EVENTS_IN_DESCRIPTION).map(flowEventLine));
    const more = events.length - FLOW_EVENTS_IN_DESCRIPTION;
    if (more > 0) lines.push(`${more} more in this annotation's extensions.flow.events.`);
  }
  if (f.replay) {
    lines.push("", `Replay: ${f.replay} has the page's DOM events, recorded with the video (inputs masked). Read it before the video: the inspect_flow tool with this annotation's ID lists what was clicked and what changed on the page after each click, and with a step number returns the page's HTML at that step.`);
  }
  if (f.video) {
    lines.push("", `Video: ${f.video} (${f.size.width}\xD7${f.size.height}). To see a moment, extract a frame, e.g. \`ffmpeg -ss 0:05 -i ${f.video} -frames:v 1 frame.png\`.`);
  }
  return lines.join("\n");
}
function flowNote(f) {
  var _a, _b;
  const data = {
    recording: f.id,
    startedAt: f.startedAt,
    ...f.durationMs !== void 0 ? { durationMs: f.durationMs } : {},
    size: f.size,
    ...f.env ? { env: f.env } : {},
    ...f.video ? { video: f.video } : {},
    ...f.replay ? { replay: f.replay } : {},
    steps: (f.steps ?? []).map((a) => a.id),
    ...f.counts ? { counts: f.counts } : {},
    events: f.events ?? []
  };
  const first = (_b = (_a = f.steps) == null ? void 0 : _a[0]) == null ? void 0 : _b.page;
  return {
    schemaVersion: 1,
    id: flowNoteId(f.id),
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    comment: flowText(f),
    status: "pending",
    page: {
      url: f.page.url,
      title: f.page.title,
      viewport: (first == null ? void 0 : first.viewport) ?? { width: f.size.width, height: f.size.height, dpr: 1 },
      colorScheme: (first == null ? void 0 : first.colorScheme) ?? "light"
    },
    target: { kind: "area", rect: { x: 0, y: 0, width: (first == null ? void 0 : first.viewport.width) ?? f.size.width, height: (first == null ? void 0 : first.viewport.height) ?? f.size.height }, elements: [] },
    extensions: { flow: data }
  };
}

export {
  AdapterRegistry,
  DEFAULT_IGNORE_ATTRIBUTE,
  sanitizeUrl,
  captureElement,
  textTarget,
  areaTarget,
  pageInfo,
  onPage,
  createAnnotation,
  filedLinks,
  filedUnlinked,
  filedToDelete,
  isUnsent,
  applyResult,
  detailLines,
  DEFAULT_RULES,
  missingSections,
  emptyReport,
  applyRules,
  severityLabel,
  toMarkdown,
  relocate,
  findText,
  setupDetails,
  notesFromJson,
  MAX_SCREENSHOTS,
  screenshotsOf,
  flowNote,
  toProjectPath,
  isLibraryPath
};
