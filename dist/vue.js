import {
  isLibraryPath,
  toProjectPath
} from "./chunk-CUF6J4OV.js";

// packages/adapter-vue/src/index.ts
var INTERNAL = /* @__PURE__ */ new Set([
  "BaseTransition",
  "Transition",
  "TransitionGroup",
  "KeepAlive",
  "Suspense",
  "Teleport",
  "RouterView",
  "RouterLink",
  "transition",
  "transition-group",
  "keep-alive",
  "router-view",
  "router-link"
]);
function nameFromFile(file) {
  var _a;
  const parts = file.replace(/\\/g, "/").split("/").filter(Boolean);
  let stem = (_a = parts.pop()) == null ? void 0 : _a.replace(/\.[^.]+$/, "");
  if (stem === "index") stem = parts.pop();
  return stem || void 0;
}
function pascal(name) {
  return name.replace(/(?:^|[-_])(\w)/g, (_, c) => c.toUpperCase());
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
function vue3Chain(el) {
  for (const node of ancestry(el)) {
    let inst = node.__vueParentComponent;
    if (!inst) continue;
    const out = [];
    for (; inst; inst = inst.parent) {
      const t = inst.type ?? {};
      const raw = t.name || t.__name || t.displayName || (t.__file ? nameFromFile(t.__file) : void 0);
      const c = { name: raw ? pascal(raw) : "Anonymous" };
      if (t.__file) c.file = t.__file;
      out.push(c);
    }
    return out;
  }
  return null;
}
function vue2Chain(el) {
  for (const node of ancestry(el)) {
    let vm = node.__vue__;
    if (!vm) continue;
    const out = [];
    for (; vm; vm = vm.$parent ?? null) {
      const o = vm.$options ?? {};
      const isRoot = vm.$root === vm;
      const raw = o.name || o._componentTag || (o.__file ? nameFromFile(o.__file) : void 0) || (isRoot ? "Root" : void 0);
      const c = { name: raw ? pascal(raw) : "Anonymous" };
      if (o.__file) c.file = o.__file;
      out.push(c);
    }
    return out;
  }
  return null;
}
function hasVue(doc) {
  if (globalThis.__VUE__) return true;
  const els = doc.body ? doc.body.querySelectorAll("*") : [];
  for (let i = 0; i < Math.min(els.length, 200); i++) {
    const e = els[i];
    if (e.__vue_app__ || e.__vueParentComponent || e.__vue__) return true;
  }
  return false;
}
function vue(options = {}) {
  const origin = typeof location !== "undefined" ? location.origin : void 0;
  const paths = { ...options.projectRoot ? { projectRoot: options.projectRoot } : {}, ...origin ? { origin } : {} };
  const maxHierarchy = options.maxHierarchy ?? 25;
  return {
    name: "vue",
    detect: () => typeof document !== "undefined" && hasVue(document),
    resolve(el) {
      var _a;
      const chain = vue3Chain(el) ?? vue2Chain(el);
      if (!chain) return null;
      const kept = [];
      for (const c of chain) {
        const file = c.file ? toProjectPath(c.file, paths) : void 0;
        if (file && isLibraryPath(file)) continue;
        if (!file && INTERNAL.has(c.name)) continue;
        if (c.name === "Anonymous" && !file) continue;
        const prev = kept[kept.length - 1];
        if (prev && prev.name === c.name && prev.file === file) continue;
        kept.push(file ? { name: c.name, file } : { name: c.name });
      }
      const nearest = kept[0];
      if (!nearest) return null;
      const result = {
        framework: "vue",
        name: nearest.name,
        hierarchy: kept.slice(0, maxHierarchy).map((c) => c.name).reverse(),
        environment: "client"
      };
      if (nearest.file) result.source = { file: nearest.file };
      const parentFile = (_a = kept[1]) == null ? void 0 : _a.file;
      if (parentFile) result.callSite = { file: parentFile };
      return result;
    }
  };
}
export {
  hasVue,
  nameFromFile,
  vue
};
