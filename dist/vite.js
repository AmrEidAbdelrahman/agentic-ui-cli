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
import { existsSync } from "fs";
import { basename, join, resolve } from "path";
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
var CONFIG_FILES = ["agentic-ui.config.ts", "agentic-ui.config.mts", "agentic-ui.config.js", "agentic-ui.config.mjs", "agentic-ui.config.cjs"];
async function loadConfigFile(root) {
  const file = CONFIG_FILES.map((f) => join(root, f)).find((f) => existsSync(f));
  if (!file) return void 0;
  const vite = await import("vite");
  if (typeof vite.runnerImport !== "function") {
    throw new Error(`Agentic UI: this Vite can't load ${basename(file)} by itself (that needs Vite 6.1 or later). Pass it in: agenticUI({ config }) with \`import config from './${basename(file)}'\`.`);
  }
  const { module } = await vite.runnerImport(file, { root, configFile: false, logLevel: "silent" });
  if (!module.default) throw new Error(`Agentic UI: ${basename(file)} has no default export. Export the config: export default defineConfig({ ... }).`);
  return module.default;
}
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
      const config = options.config ?? await loadConfigFile(root);
      resolved = resolveForBuild({ ...options, config }, vars, env.mode);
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
  CONFIG_FILES,
  agenticSource,
  agenticUI,
  vite_default as default
};
