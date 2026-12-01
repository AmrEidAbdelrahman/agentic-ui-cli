import {
  DEFINE_NAME,
  defineValue,
  resolveForBuild,
  sourceOptions
} from "./chunk-TEZJJ2GA.js";
import {
  DEFAULT_EXCLUDE,
  DEFAULT_INCLUDE,
  __dirname
} from "./chunk-J4SNMDNE.js";

// packages/build-plugin/src/webpack.ts
import { join } from "path";
import { fileURLToPath } from "url";
function loaderPath() {
  if (typeof __dirname === "string") return join(__dirname, "loader.cjs");
  return fileURLToPath(new URL("./loader.cjs", import.meta.url));
}
function loaderOptions(options, root) {
  const out = {};
  const r = options.root ?? root;
  if (r) out.root = r;
  if (options.sourceAttribute) out.sourceAttribute = options.sourceAttribute;
  if (options.componentAttribute !== void 0) out.componentAttribute = options.componentAttribute;
  if (options.include) out.include = options.include.source;
  if (options.exclude) out.exclude = options.exclude.source;
  return out;
}
function webpackRule(options = {}, root) {
  return {
    test: options.include ?? DEFAULT_INCLUDE,
    exclude: options.exclude ?? DEFAULT_EXCLUDE,
    enforce: "pre",
    use: [{ loader: loaderPath(), options: loaderOptions(options, root) }]
  };
}
var AgenticSourcePlugin = class {
  constructor(options = {}) {
    this.options = options;
  }
  options;
  apply(compiler) {
    if (this.options.enabled === false) return;
    if (!this.options.dev && compiler.options.mode === "development") return;
    compiler.options.module.rules.unshift(webpackRule(this.options, compiler.options.context ?? compiler.context));
  }
};
var webpack_default = AgenticSourcePlugin;
var AgenticUIPlugin = class {
  constructor(options = {}) {
    this.options = options;
  }
  options;
  apply(compiler) {
    const dev = compiler.options.mode === "development";
    const resolved = resolveForBuild(this.options, process.env, dev ? "development" : "production");
    const Define = compiler.webpack?.DefinePlugin;
    if (!Define) throw new Error("Agentic UI: AgenticUIPlugin needs webpack 5.");
    new Define({ [DEFINE_NAME]: JSON.stringify(defineValue(resolved)) }).apply(compiler);
    const source = sourceOptions(this.options, resolved);
    if (source && (source.dev || !dev)) compiler.options.module.rules.unshift(webpackRule(source, compiler.options.context ?? compiler.context));
  }
};

export {
  loaderPath,
  loaderOptions,
  webpackRule,
  AgenticSourcePlugin,
  webpack_default,
  AgenticUIPlugin
};
