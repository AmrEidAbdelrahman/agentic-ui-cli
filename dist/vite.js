import {
  DEFINE_NAME,
  defineValue,
  resolveForBuild,
  sourceOptions
} from "./chunk-TEZJJ2GA.js";
import {
  shouldTransform,
  transformSource
} from "./chunk-J4SNMDNE.js";

// packages/build-plugin/src/vite.ts
import { resolve } from "path";
function agenticSource(options = {}) {
  let root = options.root;
  return {
    name: "agentic-ui:source",
    enforce: "pre",
    apply: (_config, env) => options.enabled !== false && (options.dev === true || env.command === "build"),
    configResolved(config) {
      root ??= config.root;
    },
    transform(code, id) {
      if (!shouldTransform(id, options)) return null;
      return transformSource(code, id, { ...options, root });
    }
  };
}
var vite_default = agenticSource;
function agenticUI(options = {}) {
  let resolved;
  let source = null;
  let command = "serve";
  return {
    name: "agentic-ui",
    enforce: "pre",
    async config(user, env) {
      command = env.command;
      const root = resolve(user.root ?? process.cwd());
      const envDir = typeof user.envDir === "string" ? resolve(root, user.envDir) : root;
      const { loadEnv } = await import("vite");
      const vars = { ...loadEnv(env.mode, envDir, ""), ...process.env };
      resolved = resolveForBuild(options, vars, env.mode);
      return { define: { [DEFINE_NAME]: JSON.stringify(defineValue(resolved)) } };
    },
    configResolved(config) {
      const s = resolved ? sourceOptions(options, resolved) : null;
      source = s && (s.dev === true || command === "build") ? { ...s, root: s.root ?? config.root } : null;
    },
    transform(code, id) {
      if (!source || !shouldTransform(id, source)) return null;
      return transformSource(code, id, source);
    }
  };
}
export {
  agenticSource,
  agenticUI,
  vite_default as default
};
