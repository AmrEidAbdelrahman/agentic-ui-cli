// packages/adapter-attributes/src/index.ts
function parseSource(value) {
  const v = value.trim();
  if (!v) return void 0;
  const m = v.match(/^(.+?):(\d+)(?::(\d+))?$/);
  if (!m) return { file: v };
  const loc = { file: m[1], line: Number(m[2]) };
  if (m[3]) loc.column = Number(m[3]);
  return loc;
}
function* ancestry(el) {
  let node = el;
  while (node) {
    yield node;
    if (node.parentElement) {
      node = node.parentElement;
    } else {
      const root = node.getRootNode();
      node = root instanceof ShadowRoot ? root.host : null;
    }
  }
}
function attributes(options = {}) {
  const componentAttr = options.componentAttribute ?? "data-component";
  const sourceAttr = options.sourceAttribute ?? "data-source";
  const framework = options.framework ?? "attributes";
  return {
    name: "attributes",
    detect: () => typeof document !== "undefined" && document.querySelector(`[${componentAttr}],[${sourceAttr}]`) !== null,
    resolve(el) {
      var _a;
      const components = [];
      let source;
      for (const node of ancestry(el)) {
        const name = (_a = node.getAttribute(componentAttr)) == null ? void 0 : _a.trim();
        if (name && components[components.length - 1] !== name) components.push(name);
        if (!source) {
          const raw = node.getAttribute(sourceAttr);
          if (raw) source = parseSource(raw);
        }
      }
      if (components.length === 0 && !source) return null;
      const result = { framework };
      if (components.length > 0) {
        result.name = components[0];
        result.hierarchy = components.reverse();
      }
      if (source) result.source = source;
      return result;
    }
  };
}
export {
  attributes,
  parseSource
};
