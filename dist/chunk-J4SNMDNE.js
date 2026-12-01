// node_modules/.pnpm/tsup@9.0.0_postcss@8.5.32_typescript@7.0.2/node_modules/tsup/assets/esm_shims.js
import path from "path";
import { fileURLToPath } from "url";
var getFilename = () => fileURLToPath(import.meta.url);
var getDirname = () => path.dirname(getFilename());
var __dirname = /* @__PURE__ */ getDirname();

// packages/build-plugin/src/transform.ts
import { parse } from "@babel/parser";
import MagicString2 from "magic-string";
import { isAbsolute, relative, sep } from "path";

// packages/build-plugin/src/templates.ts
import { createRequire } from "module";
import { join } from "path";
import MagicString from "magic-string";
var loaders = /* @__PURE__ */ new Map();
function loaderFor(root) {
  let load = loaders.get(root);
  if (!load) {
    const fromRoot = createRequire(join(root, "package.json"));
    load = (name) => {
      try {
        return fromRoot(name);
      } catch {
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
  } catch {
    return null;
  }
  if (!template?.ast || template.lang && template.lang !== "html") return null;
  const tags = [];
  const visit = (node, top) => {
    if (!top && node.type === 1 && node.tagType === 0 && node.tag) {
      const start = node.loc.start.offset;
      tags.push({
        start,
        insertAt: start + 1 + node.tag.length,
        // type 6 is a static attribute (`data-source="x"`); bound ones (`:data-source`) are directives.
        attributes: (node.props ?? []).filter((p) => p.type === 6).map((p) => p.name)
      });
    }
    for (const child of node.children ?? []) visit(child, false);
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
  } catch {
    try {
      ast = compiler.parse(code);
      modern = false;
    } catch {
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
        attributes: (node.attributes ?? []).filter((a) => a.type === "Attribute").map((a) => a.name)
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
  const s = new MagicString(code);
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
  let stem = parts.pop()?.replace(/\.[^.]+$/, "");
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
  return (options.include ?? DEFAULT_INCLUDE).test(file) && !(options.exclude ?? DEFAULT_EXCLUDE).test(file);
}
function parserPlugins(file) {
  if (/\.tsx$/.test(file)) return ["jsx", "typescript"];
  if (/\.[cm]?ts$/.test(file)) return ["typescript"];
  return ["jsx"];
}
function displayPath(file, root) {
  const rel = isAbsolute(file) ? relative(root, file) : file;
  return rel.split(sep).join("/");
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
    ast = parse(code, { sourceType: "module", plugins, errorRecovery: true });
  } catch {
    return null;
  }
  const sourceAttr = options.sourceAttribute ?? "data-source";
  const componentAttr = options.componentAttribute === void 0 ? "data-component" : options.componentAttribute;
  const path2 = escapeAttr(displayPath(file, options.root ?? process.cwd()));
  const s = new MagicString2(code);
  let changed = false;
  const visit = (node, component, hint) => {
    let inner = component;
    switch (node.type) {
      case "FunctionDeclaration":
      case "ClassDeclaration":
      case "FunctionExpression":
      case "ClassExpression":
      case "ArrowFunctionExpression": {
        const own = node.id?.name ?? hint;
        if (isComponentName(own)) inner = own;
        break;
      }
      case "JSXOpeningElement": {
        const tag = hostTagName(node);
        if (tag && typeof node.end === "number") {
          const nameEnd = node.name.end;
          const loc = node.loc;
          let insert = "";
          if (loc && !hasAttribute(node, sourceAttr)) insert += ` ${sourceAttr}="${path2}:${loc.start.line}:${loc.start.column + 1}"`;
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
  const root = options.root ?? process.cwd();
  const tags = file.endsWith(".vue") ? vueTags(code, file, root) : svelteTags(code, root);
  if (!tags) return null;
  const componentAttr = options.componentAttribute === void 0 ? "data-component" : options.componentAttribute;
  const s = tagTemplate(code, tags, {
    path: escapeAttr(displayPath(file, root)),
    component: componentFromFile(file),
    sourceAttr: options.sourceAttribute ?? "data-source",
    componentAttr
  });
  if (!s) return null;
  return { code: s.toString(), map: s.generateMap({ source: file, includeContent: true, hires: "boundary" }) };
}

export {
  __dirname,
  DEFAULT_INCLUDE,
  DEFAULT_EXCLUDE,
  shouldTransform,
  transformSource
};
