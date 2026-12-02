import {
  isLibraryPath,
  toProjectPath
} from "./chunk-CUF6J4OV.js";

// packages/adapter-angular/src/index.ts
var ngGlobal = () => globalThis.ng;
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
function className(type) {
  var _a, _b;
  const name = ((_b = (_a = type.\u0275cmp) == null ? void 0 : _a.debugInfo) == null ? void 0 : _b.className) || type.name;
  return name ? name.replace(/^_+(?=[A-Z])/, "") : void 0;
}
function hasAngular(doc) {
  var _a;
  return typeof ((_a = ngGlobal()) == null ? void 0 : _a.getComponent) === "function" && doc.querySelector("[ng-version]") !== null;
}
function angular(options = {}) {
  const origin = typeof location !== "undefined" ? location.origin : void 0;
  const paths = { ...options.projectRoot ? { projectRoot: options.projectRoot } : {}, ...origin ? { origin } : {} };
  const maxHierarchy = options.maxHierarchy ?? 25;
  return {
    name: "angular",
    detect: () => typeof document !== "undefined" && hasAngular(document),
    resolve(el) {
      var _a, _b;
      const getComponent = (_a = ngGlobal()) == null ? void 0 : _a.getComponent;
      if (typeof getComponent !== "function") return null;
      const found = [];
      for (const node of ancestry(el)) {
        let instance = null;
        try {
          instance = getComponent(node);
        } catch {
          instance = null;
        }
        if (!instance) continue;
        const type = instance.constructor;
        const name = className(type);
        if (!name) continue;
        const info = (_b = type.\u0275cmp) == null ? void 0 : _b.debugInfo;
        let source;
        if (info == null ? void 0 : info.filePath) {
          const file = toProjectPath(info.filePath, paths);
          if (isLibraryPath(file)) continue;
          source = info.lineNumber ? { file, line: info.lineNumber } : { file };
        }
        found.push(source ? { name, source } : { name });
      }
      const nearest = found[0];
      if (!nearest) return null;
      const result = {
        framework: "angular",
        name: nearest.name,
        hierarchy: found.slice(0, maxHierarchy).map((c) => c.name).reverse(),
        environment: "client"
      };
      if (nearest.source) result.source = nearest.source;
      return result;
    }
  };
}
export {
  angular,
  className,
  hasAngular
};
