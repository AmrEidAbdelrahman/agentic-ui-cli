"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }




var _chunkRFBOEZ6Fcjs = require('./chunk-RFBOEZ6F.cjs');




var _chunkIJKBK4CHcjs = require('./chunk-IJKBK4CH.cjs');

// packages/build-plugin/src/webpack.ts
var _path = require('path');
var _url = require('url');
function loaderPath() {
  if (typeof __dirname === "string") return _path.join.call(void 0, __dirname, "loader.cjs");
  return _url.fileURLToPath.call(void 0, new URL("./loader.cjs", _chunkIJKBK4CHcjs.importMetaUrl));
}
function loaderOptions(options, root) {
  const out = {};
  const r = _nullishCoalesce(options.root, () => ( root));
  if (r) out.root = r;
  if (options.sourceAttribute) out.sourceAttribute = options.sourceAttribute;
  if (options.componentAttribute !== void 0) out.componentAttribute = options.componentAttribute;
  if (options.include) out.include = options.include.source;
  if (options.exclude) out.exclude = options.exclude.source;
  return out;
}
function webpackRule(options = {}, root) {
  return {
    test: _nullishCoalesce(options.include, () => ( _chunkIJKBK4CHcjs.DEFAULT_INCLUDE)),
    exclude: _nullishCoalesce(options.exclude, () => ( _chunkIJKBK4CHcjs.DEFAULT_EXCLUDE)),
    enforce: "pre",
    use: [{ loader: loaderPath(), options: loaderOptions(options, root) }]
  };
}
var AgenticSourcePlugin = class {
  constructor(options = {}) {
    this.options = options;
  }
  
  apply(compiler) {
    if (this.options.enabled === false) return;
    if (!this.options.dev && compiler.options.mode === "development") return;
    compiler.options.module.rules.unshift(webpackRule(this.options, _nullishCoalesce(compiler.options.context, () => ( compiler.context))));
  }
};
var webpack_default = AgenticSourcePlugin;
var AgenticUIPlugin = class {
  constructor(options = {}) {
    this.options = options;
  }
  
  apply(compiler) {
    const dev = compiler.options.mode === "development";
    const resolved = _chunkRFBOEZ6Fcjs.resolveForBuild.call(void 0, this.options, process.env, dev ? "development" : "production");
    const Define = _optionalChain([compiler, 'access', _ => _.webpack, 'optionalAccess', _2 => _2.DefinePlugin]);
    if (!Define) throw new Error("Agentic UI: AgenticUIPlugin needs webpack 5.");
    new Define({ [_chunkRFBOEZ6Fcjs.DEFINE_NAME]: JSON.stringify(_chunkRFBOEZ6Fcjs.defineValue.call(void 0, resolved)) }).apply(compiler);
    const source = _chunkRFBOEZ6Fcjs.sourceOptions.call(void 0, this.options, resolved);
    if (source && (source.dev || !dev)) compiler.options.module.rules.unshift(webpackRule(source, _nullishCoalesce(compiler.options.context, () => ( compiler.context))));
  }
};








exports.loaderPath = loaderPath; exports.loaderOptions = loaderOptions; exports.webpackRule = webpackRule; exports.AgenticSourcePlugin = AgenticSourcePlugin; exports.webpack_default = webpack_default; exports.AgenticUIPlugin = AgenticUIPlugin;
