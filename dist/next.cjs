"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }



var _chunkRC6IDVRGcjs = require('./chunk-RC6IDVRG.cjs');





var _chunkJEET33HKcjs = require('./chunk-JEET33HK.cjs');
require('./chunk-IJKBK4CH.cjs');

// packages/build-plugin/src/next.ts
var TURBOPACK_GLOBS = ["*.tsx", "*.jsx", "*.js", "*.mjs"];
function turbopackRules(existing, options) {
  const rules = { ...existing };
  const condition = options.dev ? { not: "foreign" } : { all: [{ not: "foreign" }, { not: "development" }] };
  const ours = {
    loaders: [{ loader: _chunkRC6IDVRGcjs.loaderPath.call(void 0, ), options: _chunkRC6IDVRGcjs.loaderOptions.call(void 0, options, process.cwd()) }],
    condition
  };
  for (const glob of TURBOPACK_GLOBS) {
    const prev = rules[glob];
    rules[glob] = prev === void 0 ? ours : [ours, ...Array.isArray(prev) ? prev : [prev]];
  }
  return rules;
}
function apply(config, options) {
  const userWebpack = config.webpack;
  return {
    ...config,
    webpack(webpackConfig, ctx) {
      const out = userWebpack ? userWebpack(webpackConfig, ctx) : webpackConfig;
      if (ctx.dev && !options.dev) return out;
      out.module ??= {};
      out.module.rules ??= [];
      out.module.rules.unshift(_chunkRC6IDVRGcjs.webpackRule.call(void 0, options, ctx.dir));
      return out;
    },
    turbopack: { ...config.turbopack, rules: turbopackRules(_optionalChain([config, 'access', _ => _.turbopack, 'optionalAccess', _2 => _2.rules]), options) }
  };
}
function withAgenticSource(config = {}, options = {}) {
  if (options.enabled === false) return config;
  if (typeof config === "function") return async (phase, ctx) => apply(await config(phase, ctx), options);
  return apply(config, options);
}
function applyUI(config, phase, options) {
  const resolved = _chunkJEET33HKcjs.resolveForBuild.call(void 0, options, process.env, phase === "phase-development-server" ? "development" : "production");
  const value = _chunkJEET33HKcjs.defineValue.call(void 0, resolved);
  const out = { ...config, compiler: { ...config.compiler, define: { ..._optionalChain([config, 'access', _3 => _3.compiler, 'optionalAccess', _4 => _4.define]), [_chunkJEET33HKcjs.DEFINE_NAME]: value ? JSON.stringify(value) : false } } };
  const source = _chunkJEET33HKcjs.sourceOptions.call(void 0, options, resolved);
  return source ? apply(out, source) : out;
}
function withAgenticUI(config = {}, options = {}) {
  return async (phase, ctx) => {
    const c = typeof config === "function" ? await config(phase, ctx) : config;
    return applyUI(c, phase, options);
  };
}
var next_default = withAgenticSource;




exports.default = next_default; exports.withAgenticSource = withAgenticSource; exports.withAgenticUI = withAgenticUI;
