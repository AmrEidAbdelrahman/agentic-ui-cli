"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; } function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }// node_modules/.pnpm/tsup@9.0.0_postcss@8.5.32_typescript@7.0.2/node_modules/tsup/assets/cjs_shims.js
var getImportMetaUrl = () => typeof document === "undefined" ? new URL(`file:${__filename}`).href : document.currentScript && document.currentScript.tagName.toUpperCase() === "SCRIPT" ? document.currentScript.src : new URL("main.js", document.baseURI).href;
var importMetaUrl = /* @__PURE__ */ getImportMetaUrl();

// packages/build-plugin/src/transform.ts
var _parser = require('@babel/parser');
var _magicstring = require('magic-string'); var _magicstring2 = _interopRequireDefault(_magicstring);
var _path = require('path');

// packages/build-plugin/src/templates.ts
var _module = require('module');


var loaders = /* @__PURE__ */ new Map();
function loaderFor(root) {
  let load = loaders.get(root);
  if (!load) {
    const fromRoot = _module.createRequire.call(void 0, _path.join.call(void 0, root, "package.json"));
    load = (name) => {
      try {
        return fromRoot(name);
      } catch (e) {
        return null;
      }
    };
    loaders.set(root, load);
  }
  return load;
}
function vueTags(code, file, root) {
  const sfc = loaderFor(root)("vue/compiler-sfc");
  if (!sfc) return null;
  let template;
  try {
    const { descriptor, errors } = sfc.parse(code, { filename: file });
    if (errors.length > 0) return null;
    template = descriptor.template;
  } catch (e2) {
    return null;
  }
  if (!_optionalChain([template, 'optionalAccess', _ => _.ast]) || template.lang && template.lang !== "html") return null;
  const tags = [];
  const visit = (node, top) => {
    if (!top && node.type === 1 && node.tagType === 0 && node.tag) {
      const start = node.loc.start.offset;
      tags.push({
        start,
        insertAt: start + 1 + node.tag.length,
        // type 6 is a static attribute (`data-source="x"`); bound ones (`:data-source`) are directives.
        attributes: (_nullishCoalesce(node.props, () => ( []))).filter((p) => p.type === 6).map((p) => p.name)
      });
    }
    for (const child of _nullishCoalesce(node.children, () => ( []))) visit(child, false);
  };
  visit(template.ast, true);
  return tags;
}
function svelteTags(code, root) {
  const compiler = loaderFor(root)("svelte/compiler");
  if (!compiler) return null;
  let ast;
  let modern = true;
  try {
    ast = compiler.parse(code, { modern: true });
    if (!ast.fragment) throw new Error("legacy");
  } catch (e3) {
    try {
      ast = compiler.parse(code);
      modern = false;
    } catch (e4) {
      return null;
    }
  }
  const tags = [];
  const visit = (value) => {
    if (Array.isArray(value)) {
      for (const v of value) visit(v);
      return;
    }
    if (!value || typeof value !== "object") return;
    const node = value;
    if (node.type === "SvelteHead" || node.type === "Head" || node.type === "Style" || node.type === "Script") return;
    const isElement = modern ? node.type === "RegularElement" : node.type === "Element" && typeof node.name === "string" && /^[a-z]/.test(node.name) && !node.name.includes(":");
    if (isElement && typeof node.start === "number" && node.name) {
      tags.push({
        start: node.start,
        insertAt: node.start + 1 + node.name.length,
        attributes: (_nullishCoalesce(node.attributes, () => ( []))).filter((a) => a.type === "Attribute").map((a) => a.name)
      });
    }
    for (const key of Object.keys(node)) {
      if (key === "instance" || key === "module" || key === "css" || key === "metadata" || key === "parent") continue;
      visit(node[key]);
    }
  };
  visit(modern ? ast.fragment : ast.html);
  return tags;
}
function lineColumns(code, offsets) {
  const sorted = [...new Set(offsets)].sort((a, b) => a - b);
  const out = /* @__PURE__ */ new Map();
  let line = 1;
  let lineStart = 0;
  let i = 0;
  for (const offset of sorted) {
    for (; i < offset; i++) {
      if (code.charCodeAt(i) === 10) {
        line++;
        lineStart = i + 1;
      }
    }
    out.set(offset, { line, column: offset - lineStart + 1 });
  }
  return out;
}
function tagTemplate(code, tags, attrs) {
  if (tags.length === 0) return null;
  const positions = lineColumns(code, tags.map((t) => t.start));
  const s = new (0, _magicstring2.default)(code);
  let changed = false;
  for (const tag of tags) {
    const pos = positions.get(tag.start);
    let insert = "";
    if (!tag.attributes.includes(attrs.sourceAttr)) insert += ` ${attrs.sourceAttr}="${attrs.path}:${pos.line}:${pos.column}"`;
    if (attrs.componentAttr && attrs.component && !tag.attributes.includes(attrs.componentAttr)) insert += ` ${attrs.componentAttr}="${attrs.component}"`;
    if (insert) {
      s.appendLeft(tag.insertAt, insert);
      changed = true;
    }
  }
  return changed ? s : null;
}
function componentFromFile(file) {
  const parts = file.replace(/\\/g, "/").split("/").filter(Boolean);
  let stem = _optionalChain([parts, 'access', _2 => _2.pop, 'call', _3 => _3(), 'optionalAccess', _4 => _4.replace, 'call', _5 => _5(/\.[^.]+$/, "")]);
  if (stem === "index") stem = parts.pop();
  return stem || void 0;
}

// packages/build-plugin/src/transform.ts
var DEFAULT_INCLUDE = /\.(?:m?jsx?|tsx|vue|svelte)$/;
var DEFAULT_EXCLUDE = /[\\/]node_modules[\\/]/;
function cleanId(id) {
  return id.replace(/[?#].*$/, "");
}
function shouldTransform(id, options = {}) {
  if (id.startsWith("\0")) return false;
  if (/\.(?:vue|svelte)\?/.test(id) && /[?&](?:vue|svelte|type=)/.test(id)) return false;
  const file = cleanId(id);
  return (_nullishCoalesce(options.include, () => ( DEFAULT_INCLUDE))).test(file) && !(_nullishCoalesce(options.exclude, () => ( DEFAULT_EXCLUDE))).test(file);
}
function parserPlugins(file) {
  if (/\.tsx$/.test(file)) return ["jsx", "typescript"];
  if (/\.[cm]?ts$/.test(file)) return ["typescript"];
  return ["jsx"];
}
function displayPath(file, root) {
  const rel = _path.isAbsolute.call(void 0, file) ? _path.relative.call(void 0, root, file) : file;
  return rel.split(_path.sep).join("/");
}
function escapeAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}
var isNode = (v) => typeof v === "object" && v !== null && typeof v.type === "string";
var isComponentName = (name) => typeof name === "string" && /^[A-Z]/.test(name);
function hostTagName(opening) {
  const name = opening.name;
  if (name.type !== "JSXIdentifier") return void 0;
  const tag = name.name;
  return /^[a-z]/.test(tag) ? tag : void 0;
}
function hasAttribute(opening, attr) {
  return opening.attributes.some(
    (a) => a.type === "JSXAttribute" && a.name.type === "JSXIdentifier" && a.name.name === attr
  );
}
var SKIP_KEYS = /* @__PURE__ */ new Set(["loc", "start", "end", "extra", "comments", "leadingComments", "trailingComments", "innerComments", "range"]);
function transformSource(code, id, options = {}) {
  if (!code.includes("<")) return null;
  const file = cleanId(id);
  if (/\.(?:vue|svelte)$/.test(file)) return transformTemplate(code, file, options);
  const plugins = parserPlugins(file);
  if (!plugins.includes("jsx")) return null;
  let ast;
  try {
    ast = _parser.parse.call(void 0, code, { sourceType: "module", plugins, errorRecovery: true });
  } catch (e5) {
    return null;
  }
  const sourceAttr = _nullishCoalesce(options.sourceAttribute, () => ( "data-source"));
  const componentAttr = options.componentAttribute === void 0 ? "data-component" : options.componentAttribute;
  const path = escapeAttr(displayPath(file, _nullishCoalesce(options.root, () => ( process.cwd()))));
  const s = new (0, _magicstring2.default)(code);
  let changed = false;
  const visit = (node, component, hint) => {
    let inner = component;
    switch (node.type) {
      case "FunctionDeclaration":
      case "ClassDeclaration":
      case "FunctionExpression":
      case "ClassExpression":
      case "ArrowFunctionExpression": {
        const own = _nullishCoalesce(_optionalChain([node, 'access', _6 => _6.id, 'optionalAccess', _7 => _7.name]), () => ( hint));
        if (isComponentName(own)) inner = own;
        break;
      }
      case "JSXOpeningElement": {
        const tag = hostTagName(node);
        if (tag && typeof node.end === "number") {
          const nameEnd = node.name.end;
          const loc = node.loc;
          let insert = "";
          if (loc && !hasAttribute(node, sourceAttr)) insert += ` ${sourceAttr}="${path}:${loc.start.line}:${loc.start.column + 1}"`;
          if (componentAttr && component && !hasAttribute(node, componentAttr)) insert += ` ${componentAttr}="${component}"`;
          if (insert) {
            s.appendLeft(nameEnd, insert);
            changed = true;
          }
        }
        break;
      }
    }
    for (const key of Object.keys(node)) {
      if (SKIP_KEYS.has(key)) continue;
      const value = node[key];
      let childHint;
      if (node.type === "VariableDeclarator" && key === "init") childHint = node.id.name;
      else if (node.type === "CallExpression" && key === "arguments") childHint = hint;
      else if (node.type === "AssignmentExpression" && key === "right") childHint = node.left.name;
      else if ((node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression") && key === "expression") childHint = hint;
      if (Array.isArray(value)) {
        for (const child of value) if (isNode(child)) visit(child, inner, childHint);
      } else if (isNode(value)) {
        visit(value, inner, childHint);
      }
    }
  };
  visit(ast, void 0, void 0);
  if (!changed) return null;
  return { code: s.toString(), map: s.generateMap({ source: file, includeContent: true, hires: "boundary" }) };
}
function transformTemplate(code, file, options) {
  const root = _nullishCoalesce(options.root, () => ( process.cwd()));
  const tags = file.endsWith(".vue") ? vueTags(code, file, root) : svelteTags(code, root);
  if (!tags) return null;
  const componentAttr = options.componentAttribute === void 0 ? "data-component" : options.componentAttribute;
  const s = tagTemplate(code, tags, {
    path: escapeAttr(displayPath(file, root)),
    component: componentFromFile(file),
    sourceAttr: _nullishCoalesce(options.sourceAttribute, () => ( "data-source")),
    componentAttr
  });
  if (!s) return null;
  return { code: s.toString(), map: s.generateMap({ source: file, includeContent: true, hires: "boundary" }) };
}







exports.importMetaUrl = importMetaUrl; exports.DEFAULT_INCLUDE = DEFAULT_INCLUDE; exports.DEFAULT_EXCLUDE = DEFAULT_EXCLUDE; exports.shouldTransform = shouldTransform; exports.transformSource = transformSource;
