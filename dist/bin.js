#!/usr/bin/env node

// packages/cli/src/detect.ts
import { existsSync as existsSync3, readdirSync, readFileSync as readFileSync3 } from "fs";
import path3 from "path";

// packages/bridge/src/config.ts
import { randomBytes } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { createServer } from "net";
import path from "path";
var DIR = ".agentic-ui";
function bridgePaths(root) {
  const dir = path.join(root, DIR);
  return {
    dir,
    config: path.join(dir, "local.json"),
    annotations: path.join(dir, "annotations.json"),
    log: path.join(dir, "bridge.log"),
    pid: path.join(dir, "bridge.pid"),
    screenshots: path.join(dir, "screenshots"),
    flows: path.join(dir, "flows")
  };
}
function findRoot(start = process.cwd()) {
  for (let dir = path.resolve(start); ; dir = path.dirname(dir)) {
    if (existsSync(bridgePaths(dir).config)) return dir;
    if (existsSync(path.join(dir, ".git"))) return dir;
    if (path.dirname(dir) === dir) break;
  }
  return path.resolve(start);
}
function readConfig(root) {
  try {
    const c = JSON.parse(readFileSync(bridgePaths(root).config, "utf8"));
    if (typeof c.port !== "number" || typeof c.token !== "string" || c.token.length < 16) return null;
    const config = { port: c.port, token: c.token };
    if (Array.isArray(c.origins)) config.origins = c.origins.filter((o) => typeof o === "string");
    if (Array.isArray(c.paired)) {
      config.paired = c.paired.filter((p) => !!p && typeof p.id === "string" && /^[a-p]{32}$/.test(p.id) && typeof p.token === "string" && p.token.length >= 32);
    }
    return config;
  } catch {
    return null;
  }
}
function isFree(port) {
  return new Promise((resolve) => {
    const srv = createServer();
    srv.once("error", () => resolve(false));
    srv.listen(port, "127.0.0.1", () => srv.close(() => resolve(true)));
  });
}
async function pickPort() {
  for (let i = 0; i < 50; i++) {
    const port = 47e3 + Math.floor(Math.random() * 2e3);
    if (await isFree(port)) return port;
  }
  throw new Error("no free port found in 47000-48999");
}
async function ensureConfig(root) {
  const existing = readConfig(root);
  if (existing) return existing;
  const p = bridgePaths(root);
  mkdirSync(p.dir, { recursive: true });
  writeFileSync(path.join(p.dir, ".gitignore"), "# Local bridge state: never commit.\n*\n");
  const config = { port: await pickPort(), token: randomBytes(24).toString("hex") };
  writeFileSync(p.config, `${JSON.stringify(config, null, 2)}
`, { mode: 384 });
  return config;
}

// packages/bridge/src/setup.ts
import { copyFileSync, existsSync as existsSync2, mkdirSync as mkdirSync2, readFileSync as readFileSync2, realpathSync, writeFileSync as writeFileSync2 } from "fs";
import { homedir } from "os";
import path2 from "path";
var BIN_DIR = path2.join(".agentic-ui", "bin");
var BIN_FILE = "bridge.mjs";
var SERVER_NAME = "agentic-ui";
var SETUP_AGENTS = ["codex", "grok", "gemini", "cursor", "copilot"];
function setupTarget(agent, opts) {
  const editorBin = `\${userHome}/${BIN_DIR.split(path2.sep).join("/")}/${BIN_FILE}`;
  const editorArgs = (name) => [editorBin, "mcp", "--agent", name, "--root", "${workspaceFolder}"];
  switch (agent) {
    case "codex":
      return { agent, label: "Codex", file: path2.join(opts.home, ".codex/config.toml"), format: "toml", project: false, command: "node", args: [opts.bin, "mcp", "--agent", "codex"], extra: { startup_timeout_sec: 20 } };
    case "grok":
      return { agent, label: "Grok Build", file: path2.join(opts.home, ".grok/config.toml"), format: "toml", project: false, command: "node", args: [opts.bin, "mcp", "--agent", "grok"] };
    case "gemini":
      return { agent, label: "Gemini CLI", file: path2.join(opts.home, ".gemini/settings.json"), format: "json", key: "mcpServers", project: false, command: "node", args: [opts.bin, "mcp", "--agent", "gemini"] };
    case "cursor":
      return { agent, label: "Cursor", file: path2.join(opts.root, ".cursor/mcp.json"), format: "json", key: "mcpServers", project: true, command: "node", args: editorArgs("cursor") };
    case "copilot":
      return { agent, label: "GitHub Copilot (VS Code)", file: path2.join(opts.root, ".vscode/mcp.json"), format: "json", key: "servers", project: true, command: "node", args: editorArgs("copilot"), extra: { type: "stdio" } };
  }
}
var tomlString = (s) => JSON.stringify(s);
function tomlValue(v) {
  if (typeof v === "string") return tomlString(v);
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return `[${v.map(tomlValue).join(", ")}]`;
  throw new Error(`can't write ${typeof v} to TOML`);
}
function withTomlServer(text, entry) {
  const header = `[mcp_servers.${SERVER_NAME}]`;
  const table = [header, ...Object.entries(entry).map(([k, v]) => `${k} = ${tomlValue(v)}`)].join("\n");
  const lines = text.split("\n");
  const isOurs = (l) => /^\s*\[\s*mcp_servers\s*\.\s*("agentic-ui"|agentic-ui)\s*\]\s*(#.*)?$/.test(l);
  const start = lines.findIndex(isOurs);
  if (start < 0) {
    const body = text.replace(/\s*$/, "");
    return `${body}${body ? "\n\n" : ""}${table}
`;
  }
  let end = start + 1;
  while (end < lines.length && !(/^\s*\[/.test(lines[end]) && !lines[end].includes(`${SERVER_NAME}.`))) end++;
  while (end > start + 1 && lines[end - 1].trim() === "") end--;
  return [...lines.slice(0, start), table, ...lines.slice(end)].join("\n").replace(/\s*$/, "\n");
}
function writeServer(t) {
  const entry = { ...t.extra?.type ? { type: t.extra.type } : {}, command: t.command, args: t.args, ...Object.fromEntries(Object.entries(t.extra ?? {}).filter(([k]) => k !== "type")) };
  const existed = existsSync2(t.file);
  const before = existed ? readFileSync2(t.file, "utf8") : "";
  let after;
  if (t.format === "toml") {
    after = withTomlServer(before, entry);
  } else {
    let json = {};
    if (before.trim()) {
      try {
        json = JSON.parse(before);
      } catch {
        throw new Error(`${t.file} isn't valid JSON (comments aren't supported), so it was left alone. Add this under "${t.key}": "${SERVER_NAME}": ${JSON.stringify(entry)}`);
      }
    }
    const servers = json[t.key] && typeof json[t.key] === "object" ? json[t.key] : {};
    json[t.key] = { ...servers, [SERVER_NAME]: entry };
    after = `${JSON.stringify(json, null, 2)}
`;
  }
  if (after === before) return "unchanged";
  mkdirSync2(path2.dirname(t.file), { recursive: true });
  writeFileSync2(t.file, after);
  return existed ? "updated" : "created";
}
function installBridge(running, home, bundled) {
  if (!bundled) return { file: running, copied: false };
  const file = path2.join(home, BIN_DIR, BIN_FILE);
  const same = existsSync2(file) && realpathSync(file) === realpathSync(running);
  if (same) return { file, copied: false };
  const changed = !existsSync2(file) || !readFileSync2(file).equals(readFileSync2(running));
  if (changed) {
    mkdirSync2(path2.dirname(file), { recursive: true });
    copyFileSync(running, file);
  }
  return { file, copied: changed };
}
function runSetup(agent, opts) {
  if (!SETUP_AGENTS.includes(agent)) {
    throw new Error(`setup knows ${SETUP_AGENTS.join(", ")}. Claude Code uses the agentic-ui plugin instead; for another MCP client, add this server yourself: node ~/.agentic-ui/bin/bridge.mjs mcp --agent mcp`);
  }
  const home = opts.home ?? homedir();
  const bridge = installBridge(opts.running, home, opts.bundled);
  const target = setupTarget(agent, { home, root: opts.root, bin: bridge.file });
  if (!opts.bundled && target.project) target.args[0] = bridge.file;
  return { target, action: writeServer(target), bridge };
}

// packages/cli/src/detect.ts
var InitError = class extends Error {
};
function readJson(file) {
  try {
    return JSON.parse(readFileSync3(file, "utf8"));
  } catch {
    throw new InitError(`couldn't read ${file}`);
  }
}
function detectPackageManager(appDir, root, pkg) {
  const declared = typeof pkg.packageManager === "string" ? pkg.packageManager.split("@")[0] : void 0;
  if (declared === "pnpm" || declared === "yarn" || declared === "bun" || declared === "npm") return declared;
  for (let dir = appDir; ; dir = path3.dirname(dir)) {
    if (existsSync3(path3.join(dir, "pnpm-lock.yaml"))) return "pnpm";
    if (existsSync3(path3.join(dir, "yarn.lock"))) return "yarn";
    if (existsSync3(path3.join(dir, "bun.lock")) || existsSync3(path3.join(dir, "bun.lockb"))) return "bun";
    if (existsSync3(path3.join(dir, "package-lock.json"))) return "npm";
    if (dir === root || path3.dirname(dir) === dir) return "npm";
  }
}
var NOT_PAGES = /* @__PURE__ */ new Set(["node_modules", "dist", "build", "out", "public", "coverage", "dist-staging"]);
function htmlPages(appDir) {
  const found = [];
  const walk = (dir, depth) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith(".")) continue;
      const p = path3.join(dir, e.name);
      if (e.isDirectory()) {
        if (depth < 4 && !NOT_PAGES.has(e.name)) walk(p, depth + 1);
      } else if (e.name.endsWith(".html")) found.push(p);
    }
  };
  walk(appDir, 0);
  const main2 = path3.join(appDir, "index.html");
  return [main2, ...found.filter((f) => f !== main2).sort()].filter((f) => existsSync3(f));
}
function pageEntry(appDir, html) {
  const text = readFileSync3(html, "utf8");
  const m = text.match(/<script[^>]*type=["']module["'][^>]*src=["']([^"']+)["']/i) ?? text.match(/<script[^>]*src=["']([^"']+)["'][^>]*type=["']module["']/i);
  if (!m || /^(https?:)?\/\//.test(m[1])) return null;
  const src = m[1].split(/[?#]/)[0];
  const file = src.startsWith("/") ? path3.join(appDir, src.slice(1)) : path3.join(path3.dirname(html), src);
  return existsSync3(file) ? file : null;
}
function viteEntries(appDir) {
  const html = path3.join(appDir, "index.html");
  if (!existsSync3(html)) throw new InitError("found Vite but no index.html; add the dev-only import to your entry file by hand (see the README)");
  const main2 = pageEntry(appDir, html);
  if (!main2) throw new InitError("couldn't find the module script in index.html, or the file it points at");
  const all = [main2];
  for (const page of htmlPages(appDir).slice(1)) {
    const e = pageEntry(appDir, page);
    if (e && !all.includes(e)) all.push(e);
  }
  return all;
}
function nextLayout(appDir) {
  for (const dir of ["app", "src/app"]) {
    for (const ext of ["tsx", "jsx", "js", "ts"]) {
      const file = path3.join(appDir, dir, `layout.${ext}`);
      if (existsSync3(file)) return file;
    }
  }
  throw new InitError("found Next.js but no App Router root layout (app/layout.tsx); the Pages Router is not supported yet");
}
function angularApp(appDir) {
  const file = path3.join(appDir, "angular.json");
  const json = readJson(file);
  const projects = json.projects ?? {};
  const name = (typeof json.defaultProject === "string" && projects[json.defaultProject] ? json.defaultProject : void 0) ?? Object.keys(projects).find((k) => projects[k]?.projectType === "application");
  if (!name) throw new InitError("angular.json has no application project");
  const options = projects[name]?.architect?.build?.options ?? {};
  const main2 = options.browser ?? options.main;
  if (typeof main2 !== "string") throw new InitError(`couldn't find the browser entry (build options "browser") of ${name} in angular.json`);
  const entry = path3.join(appDir, main2);
  if (!existsSync3(entry)) throw new InitError(`angular.json points at ${main2}, which doesn't exist`);
  return { angular: { file, project: name }, entry };
}
function detectProject(appDir, options = {}) {
  const pkgFile = path3.join(appDir, "package.json");
  if (!existsSync3(pkgFile)) throw new InitError(`no package.json in ${appDir}; run init in your app's folder`);
  const pkg = readJson(pkgFile);
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (options.extension) {
    const root2 = findRoot(appDir);
    return {
      appDir,
      root: root2,
      framework: deps.next ? "next" : deps.vite ? "vite" : "other",
      packageManager: detectPackageManager(appDir, root2, pkg),
      typescript: existsSync3(path3.join(appDir, "tsconfig.json"))
    };
  }
  if (deps["@sveltejs/kit"]) throw new InitError("this is a SvelteKit app, which init can't set up yet. Set it up by hand: the build plugin in vite.config, and the start module loaded from src/hooks.client.ts (see the README)");
  if (deps.nuxt) throw new InitError("this is a Nuxt app, which init can't set up yet. Set it up by hand: the build plugin in nuxt.config's vite.plugins, and the start module loaded from a client plugin, plugins/agentic-ui.client.ts (see the README)");
  let framework;
  let ui;
  if (deps["@angular/core"]) {
    if (!existsSync3(path3.join(appDir, "angular.json"))) throw new InitError("found Angular but no angular.json; init sets up Angular CLI apps. Set others up by hand (see the README)");
    framework = "angular";
    ui = "angular";
  } else if (deps.next) {
    if (!deps.react) throw new InitError("found Next.js but not React");
    framework = "next";
    ui = "react";
  } else if (deps.vite) {
    framework = "vite";
    const found = ["react", "vue", "svelte"].filter((u) => deps[u]);
    if (found.length === 0) throw new InitError("found Vite but not React, Vue or Svelte; set the toolbar up by hand (see the README)");
    ui = found[0];
  } else {
    throw new InitError("init sets up React (Vite or Next.js), Vue and Svelte (Vite) and Angular (Angular CLI) apps; this is none of them. Set it up by hand (see the README)");
  }
  const root = findRoot(appDir);
  const project = {
    appDir,
    root,
    framework,
    ui,
    packageManager: detectPackageManager(appDir, root, pkg),
    typescript: existsSync3(path3.join(appDir, "tsconfig.json"))
  };
  if (framework === "vite") {
    project.entries = viteEntries(appDir);
    project.entry = project.entries[0];
  } else if (framework === "next") project.layout = nextLayout(appDir);
  else Object.assign(project, angularApp(appDir));
  if (/\.tsx?$/.test(project.entry ?? project.layout ?? "")) project.typescript = true;
  return project;
}
function projectName(p) {
  if (p.framework === "next") return "Next.js App Router";
  if (p.framework === "angular") return "Angular CLI";
  if (p.framework === "vite") return `Vite + ${{ react: "React", vue: "Vue", svelte: "Svelte", angular: "Angular" }[p.ui ?? "react"]}`;
  return "web";
}
function stagingBuild(p) {
  if (p.framework === "angular") return "ng build --configuration staging";
  if (p.framework === "next") return "APP_ENV=staging next build";
  return "vite build --mode staging (or APP_ENV=staging vite build)";
}

// packages/cli/src/init.ts
import { spawn, spawnSync } from "child_process";
import { existsSync as existsSync4, mkdirSync as mkdirSync3, readdirSync as readdirSync2, readFileSync as readFileSync4, unlinkSync, writeFileSync as writeFileSync3 } from "fs";
import { homedir as homedir2 } from "os";
import path4 from "path";

// packages/cli/src/templates.ts
var MARKER = "Added by `agentic-ui init`";
var EXTENSION_PACKAGES = ["@agentic-ui/bridge"];
function envVar(framework) {
  return framework === "vite" ? "VITE_AGENTIC_UI_BRIDGE" : "NEXT_PUBLIC_AGENTIC_UI_BRIDGE";
}
var STANDALONE_PACKAGES = ["@agentic-ui-dev-tool/toolbar"];
function packagesFor(framework, ui) {
  return [
    "@agentic-ui-dev-tool/toolbar",
    ...framework === "angular" ? [] : ["@agentic-ui/build-plugin", "@agentic-ui/adapter-attributes"],
    `@agentic-ui/adapter-${ui}`,
    "@agentic-ui/handler-clipboard",
    ...framework === "angular" ? [] : ["@agentic-ui/handler-mcp", "@agentic-ui/bridge"]
  ];
}
function pluginImport(framework, standalone) {
  return standalone ? `@agentic-ui-dev-tool/toolbar/${framework}` : `@agentic-ui/build-plugin/${framework}`;
}
function from(name, standalone) {
  const pkg = { attributes: "adapter-attributes", react: "adapter-react", vue: "adapter-vue", svelte: "adapter-svelte", angular: "adapter-angular", clipboard: "handler-clipboard" };
  return standalone ? `@agentic-ui-dev-tool/toolbar/${name}` : `@agentic-ui/${pkg[name]}`;
}
function startModule(o) {
  const standalone = o.standalone === true;
  if (o.framework === "angular") {
    return `// ${MARKER}. Starts the Agentic UI toolbar as agentic-ui.config says. angular.json
// sets __AGENTIC_UI_ENV__ per build configuration; production builds never load this file.
import { resolveConfig, start as startToolbar } from '@agentic-ui-dev-tool/toolbar';
import { angular } from '${from("angular", standalone)}';
import { clipboard } from '${from("clipboard", standalone)}';
import uiConfig from '${o.configPath ?? "../agentic-ui.config"}';

declare const __AGENTIC_UI_ENV__: string;

export function start() {
  const { config, errors } = resolveConfig({ config: uiConfig, env: { AGENTIC_UI_ENV: __AGENTIC_UI_ENV__ } });
  if (errors.length) {
    console.error(errors.join('\\n'));
    return null;
  }
  return startToolbar(config, { adapters: [angular()], handlers: [clipboard()] });
}
`;
  }
  const bridge = standalone ? o.claude === true : true;
  const env = o.framework === "vite" ? "import.meta.env.VITE_AGENTIC_UI_BRIDGE" : "process.env.NEXT_PUBLIC_AGENTIC_UI_BRIDGE";
  const uiAdapter = o.ui === "react" && bridge ? "react(bridge ? { resolveServerFrames: bridge.resolveServerFrames } : {})" : `${o.ui}()`;
  const lines = [
    `// ${MARKER}. Starts the Agentic UI toolbar as agentic-ui.config says. Builds without`,
    "// the toolbar (production, unless the config lists it) never load this file.",
    '/// <reference types="@agentic-ui-dev-tool/toolbar/config" />',
    "import { start as startToolbar } from '@agentic-ui-dev-tool/toolbar';",
    `import { attributes } from '${from("attributes", standalone)}';`,
    `import { ${o.ui} } from '${from(o.ui, standalone)}';`,
    `import { clipboard } from '${from("clipboard", standalone)}';`,
    ...bridge ? [`import { mcpFromEnv } from '${standalone ? "@agentic-ui-dev-tool/toolbar/claude" : "@agentic-ui/handler-mcp"}';`] : [],
    "",
    "export function start() {",
    ...bridge ? [
      "  // Port and token of the local bridge, from .env.development.local. Staging builds have none.",
      `  const bridge = mcpFromEnv(${env});`
    ] : [],
    "  return startToolbar(__AGENTIC_UI__, {",
    "    // attributes() first: in staging builds names are minified, and the build plugin writes the",
    "    // real component names and files onto the elements.",
    `    adapters: [attributes(), ${uiAdapter}],`,
    `    handlers: ${bridge ? "bridge ? [clipboard(), bridge] : [clipboard()]" : "[clipboard()]"},`,
    "  });",
    "}",
    ""
  ];
  return lines.join("\n");
}
var ANGULAR_HOOK = `
// Agentic UI toolbar, in builds whose angular.json configuration sets __AGENTIC_UI_ENV__ (${MARKER}).
declare const __AGENTIC_UI_ENV__: string | undefined;
if (typeof __AGENTIC_UI_ENV__ !== 'undefined' && __AGENTIC_UI_ENV__) void import('./agentic-ui.start').then((m) => m.start());
`;
var viteHook = (start = "./agentic-ui.start") => `
// Agentic UI toolbar, in builds whose agentic-ui.config has it (${MARKER}).
if (typeof __AGENTIC_UI__ !== 'undefined' && __AGENTIC_UI__) void import('${start}').then((m) => m.start());
`;
var VITE_HOOK = viteHook();
var OLD_VITE_HOOK = `
// Agentic UI Dev Tool, development only (${MARKER}).
if (import.meta.env.DEV) void import('./agentic-ui.dev').then((m) => m.start());
`;
function nextComponent(typescript) {
  const stop = typescript ? "let stop: (() => void) | undefined;" : "let stop;";
  return `'use client';
// ${MARKER}. Renders nothing. Loads the Agentic UI toolbar in builds whose
// agentic-ui.config has it; other builds drop the import entirely.
import { useEffect } from 'react';

export function AgenticUIToolbar() {
  useEffect(() => {
    if (typeof __AGENTIC_UI__ !== 'undefined' && __AGENTIC_UI__) {
      let cancelled = false;
      ${stop}
      void import('./agentic-ui.start').then((m) => {
        if (!cancelled) stop = m.start().destroy;
      });
      return () => {
        cancelled = true;
        stop?.();
      };
    }
  }, []);
  return null;
}
`;
}
function configFile(kind, framework = "vite") {
  if (framework === "angular") {
    return `// ${MARKER}. What the Agentic UI toolbar does in each build.
// angular.json names the build: its "development" and "staging" configurations set
// __AGENTIC_UI_ENV__; production sets nothing, so it contains none of the toolbar.
// Every setting: https://github.com/AmrEidAbdelrahman/agentic-ui-cli#readme
import { defineConfig } from '@agentic-ui-dev-tool/toolbar/config';

export default defineConfig({
  environments: ['development', 'staging'],
  // Who sees it. Default: everyone in development; elsewhere only after ?feedback=on.
  // access: { mode: 'open' },
  features: {
    screenshots: true,
  },
  // Ticket fields on notes (expected, actual, steps, severity, type):
  // fields: { types: ['Bug', 'Change'], severities: ['Blocker', 'Major', 'Minor'] },
  // Elements whose content never goes in a note or screenshot:
  // privacy: { mask: ['[data-private]'] },
});
`;
  }
  const head = kind === "cjs" ? "const { defineConfig } = require('@agentic-ui-dev-tool/toolbar/config');\n\nmodule.exports = defineConfig({" : "import { defineConfig } from '@agentic-ui-dev-tool/toolbar/config';\n\nexport default defineConfig({";
  return `// ${MARKER}. What the Agentic UI toolbar does in each build.
// AGENTIC_UI_* variables override it per environment, e.g. AGENTIC_UI_FEATURES=-screenshots.
// Every setting: https://github.com/AmrEidAbdelrahman/agentic-ui-build#readme
${head}
  // Builds that get the toolbar; others contain none of it. A build is "staging" with
  // APP_ENV=staging${kind === "ts" || kind === "esm" ? " (Vite: or vite build --mode staging)" : ""}.
  environments: ['development', 'staging'],
  // Who sees it. Default: everyone in development; elsewhere only after ?feedback=on.
  // For a passcode: access: { mode: 'passcode' }, and set AGENTIC_UI_PASSCODE when building.
  // access: { mode: 'url-flag' },
  features: {
    screenshots: true,
    // File paths and lines in notes. Turn off if testers outside the team see them.
    sourceInfo: true,
  },
  // Ticket fields on notes (expected, actual, steps, severity, type):
  // fields: { types: ['Bug', 'Change'], severities: ['Blocker', 'Major', 'Minor'] },
  // Elements whose content never goes in a note or screenshot:
  // privacy: { mask: ['[data-private]'] },
});
`;
}
var PAIR_SKILL = `---
name: agentic-ui-pair
description: Pair the Agentic UI toolbar on the dev page (npm run dev) with this Claude Code session, so the notes sent from it come here. Use when the developer asks to pair or connect the toolbar.
allowed-tools: mcp__agentic-ui__pair_extension
---

<!-- ${MARKER} -->

Call the \`pair_extension\` tool from the agentic-ui MCP server. Show the developer the pairing code exactly as it returns it, then tell them: on the dev page, click **Pair agent** on the Agentic UI toolbar, enter the code and click **Pair**. Notes they send from the toolbar then come to this session. Then add, as is: "For notes to reach me as they're sent (rather than when you ask me to fix the pending UI notes), start Claude Code with \`claude --dangerously-load-development-channels server:agentic-ui\`." Say nothing else.
`;
var SKILL = `---
name: fix-ui-annotations
description: Fix the UI annotations sent from the Agentic UI toolbar or Chrome extension, either through the local agentic-ui MCP server, as Jira tickets labeled agentic-ui, as Azure DevOps work items tagged agentic-ui, or as Linear, GitHub or GitLab issues labeled agentic-ui. Use when asked to fix pending annotations, UI notes, toolbar comments, a Jira key such as SHOP-142, an Azure DevOps work item such as #1234, a Linear issue such as ENG-12, a GitHub issue such as acme/shop#12, a GitLab issue such as web/shop#12, or the open agentic-ui tickets, or to keep fixing annotations as they come in.
---

<!-- ${MARKER}. -->

The developer clicks elements in their running app, writes a comment, and sends it to you through the \`agentic-ui\` MCP server. Each annotation has the comment, the element (selector, visible text, test id, classes), and usually the React component hierarchy with a call site (where the component is rendered) and a source (where the clicked element's JSX is written).

## Fixing pending annotations

1. Call \`list_pending\`.
2. For each annotation:
   - Read the comment, then open the call site and source files. Decide which one the comment is about: a shared component (source) or the page that uses it (call site). Prefer the call site unless the comment is clearly about the component everywhere.
   - If there is no file location, or it looks stale, search the codebase for the element details (test id, aria-label, visible text, class names).
   - For a large or unclear change, call \`acknowledge\` first with a short plan or question.
   - Make the change.
   - Call \`resolve\` with a one-line summary the developer will see on the pin, for example "FilterPanel: Apply button is full width below 640px".
   - If no change is needed, or you can't do it, call \`dismiss\` with the reason.
3. Finish with a short list of what you changed.

A **recorded flow** is one annotation titled "Recorded flow" (ID \`flow-\u2026\`): the developer's description of a bug that takes several steps, the errors, warnings and failed requests logged on the page while recording, and the path of the screen recording in the project (\`.agentic-ui/flows/\`). Its numbered steps are separate annotations that say "Flow step: N of recorded flow flow-\u2026". Read the flow first and look for the cause in its problems; use the steps' elements and sources to find the code. If the flow has a "Replay:" line, it was recorded with the page's DOM too: call the \`inspect_flow\` tool with the flow's ID first for what was clicked and what changed on the page after each click, and with a step number for the page's HTML at that step. If you need to see a moment of the video, extract a frame with \`ffmpeg\` and read the image. Resolve the flow and its steps together.

## Fixing them as they come in

When asked to keep going, call \`watch\` after the pending list is empty. It returns new annotations as they arrive, or nothing after 60 seconds; fix what it returns, then call \`watch\` again. Stop when the developer says so.

In Claude Code, when the session runs the bridge as a channel, new annotations arrive on their own as a \`<channel source="agentic-ui">\` message, so there is no need to call \`watch\`. Call \`acknowledge\` before starting each one; if it says another session has it or it is already resolved, skip it.

If a note is ambiguous, or you need the developer to choose, call \`ask_developer\` with the note's ID instead of asking in the terminal or chat. The question appears on the note's pin in the browser, with any \`options\` as buttons, and the tool returns the answer. If it returns without one, move on; the answer comes later (see below). In Claude Code, permission prompts for the note you're working on also appear on its pin, so the developer can allow or deny from the browser.

The developer can also write to you from the extension's side panel. Answer with the \`reply\` tool, since the developer is reading the browser, not the terminal. In Claude Code, their messages and late answers arrive as \`<channel source="agentic-ui" kind="message">\` and \`kind="answer"\`. Agents without channels, such as Cursor, find them at the end of a tool result from the agentic-ui server, under "From the developer, in the browser:".

## Fixing Jira tickets

Testers and PMs file annotations from staging with the Chrome extension. Each becomes a Jira issue labeled \`agentic-ui\`. Read them with the Atlassian MCP server (\`https://mcp.atlassian.com/v1/mcp/authv2\`); if it isn't connected, ask the developer to add it and stop.

1. Find the issues:
   - For a key such as "fix SHOP-142", read that issue.
   - For "the open agentic-ui tickets in SHOP", search with JQL: \`project = SHOP AND labels = agentic-ui AND statusCategory != Done ORDER BY created ASC\`. Skip the ones in a review status (such as "In Review" or "QA"): they are fixed and deployed, waiting for their reporter.
2. For each issue, take the annotation JSON from the collapsed "Agent context" section of the description. If the description says the JSON was shortened, read the \`annotation.json\` attachment instead. Look at \`screenshot.webp\` too if you can read attachments; the selected element is outlined.
3. Find the code:
   - Use \`component.source\` and \`component.callSite\` when they are there (localhost builds).
   - Otherwise search for the grep anchors: \`anchors.testId\` (data-testid), \`anchors.ariaLabel\`, \`anchors.text\` (visible text), then \`anchors.classNames\`. Narrow down with \`page.route\` or the URL path to find the page that renders it.
4. If \`build.commit\` is set, run \`git log --oneline <commit>..HEAD -- <file>\` for the file you will edit. If it changed since that commit, tell the developer before editing: the tester may have seen older code.
5. Make the change. Leave it on the current branch; don't commit, push or open a pull request unless the developer asks.
6. Comment on the issue with what you changed (files and a one-line summary).
7. Leave the issue's status as it is. The developer moves it to review from the extension once the fix is deployed, so the reporter checks it on a build that has it.
8. Finish with a list of issues and what you changed in each.

## Fixing Azure DevOps work items

Annotations filed to Azure DevOps become work items tagged \`agentic-ui\`. Read them with Microsoft's Azure DevOps MCP server (\`npx -y @azure-devops/mcp <organization>\`); if it isn't connected, ask the developer to add it and stop.

1. Find the work items:
   - For a number such as "fix #1234" or "fix work item 1234", read that work item.
   - For "the open agentic-ui work items in Shop", run a WIQL query: \`SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = 'Shop' AND [System.Tags] CONTAINS 'agentic-ui' AND [System.State] NOT IN ('Done', 'Closed', 'Resolved', 'Removed') ORDER BY [System.CreatedDate] ASC\`. State names depend on the project's process; adjust them if the query finds nothing.
2. For each work item, take the annotation JSON from the "Agent context (annotation.json)" block at the end of Repro Steps (Bugs) or Description (other types). If it says the JSON was too large, read the \`annotation.json\` attachment instead. Look at \`screenshot.webp\` too if you can read attachments; the selected element is outlined.
3. Find the code and check \`build.commit\` as in steps 3 and 4 for Jira above.
4. Make the change. Leave it on the current branch; don't commit, push or open a pull request unless the developer asks.
5. Comment on the work item with what you changed (files and a one-line summary).
6. Leave the work item's state as it is. The developer moves it to review from the extension once the fix is deployed, so the reporter checks it on a build that has it.
7. Finish with a list of work items and what you changed in each.

## Fixing GitHub issues

Annotations filed to GitHub become issues labeled \`agentic-ui\`, without a screenshot (GitHub's API can't attach images). Read them with the GitHub CLI (\`gh\`), or GitHub's MCP server if it is connected. If neither works, ask the developer to run \`gh auth login\` and stop.

1. Find the issues:
   - For "fix acme/shop#12" or "fix GitHub issue 12", read it: \`gh issue view 12 --repo acme/shop --json number,title,body\`. A bare "#12" could also be an Azure DevOps work item or a GitLab issue: if more than one is set up, ask which.
   - For "the open agentic-ui issues", list them: \`gh issue list --repo <owner/name> --label agentic-ui --state open --json number,title\`. Without a repository named, use the current repository's.
2. For each issue, take the annotation JSON from the collapsed "Agent context (annotation.json)" block at the end of the body.
3. Find the code and check \`build.commit\` as in steps 3 and 4 for Jira above.
4. Make the change. Leave it on the current branch; don't commit, push or open a pull request unless the developer asks. If they do open one, add "Fixes #12" to its description so the issue closes when it merges.
5. Comment on the issue with what you changed (files and a one-line summary): \`gh issue comment 12 --repo acme/shop --body "\u2026"\`. Leave the issue open for review unless the developer says to close it.
6. Finish with a list of issues and what you changed in each.

## Fixing Linear issues

Annotations filed to Linear become issues labeled \`agentic-ui\`, with the screenshot in the description. Read them with Linear's MCP server (\`claude mcp add --transport http linear https://mcp.linear.app/mcp\`). If it isn't connected, ask the developer to add it and stop.

1. Find the issues:
   - For "fix ENG-12", get that issue.
   - For "the open agentic-ui issues", list the issues labeled \`agentic-ui\` that aren't done or canceled, in the team the developer names (ask if there are several).
2. For each issue, take the annotation JSON from the "Agent context (annotation.json)" code block at the end of the description. Look at the screenshot too if you can open it; the selected element is outlined.
3. Find the code and check \`build.commit\` as in steps 3 and 4 for Jira above.
4. Make the change. Leave it on the current branch; don't commit, push or open a pull request unless the developer asks. If they do open one, put "ENG-12" in its branch name or title so Linear links it.
5. Comment on the issue with what you changed (files and a one-line summary). Leave its state as it is unless the developer says otherwise.
6. Finish with a list of issues and what you changed in each.

## Fixing GitLab issues

Annotations filed to GitLab become issues labeled \`agentic-ui\`, with the screenshot in the description. Read them with the GitLab CLI (\`glab\`). If it isn't signed in, ask the developer to run \`glab auth login\` (with \`--hostname\` for a self-managed GitLab) and stop.

1. Find the issues:
   - For "fix web/shop#12" or "fix GitLab issue 12", read it: \`glab issue view 12 --repo web/shop --output json\`. A bare "#12" could also be a GitHub issue or an Azure DevOps work item: if more than one is set up, ask which.
   - For "the open agentic-ui issues", list them: \`glab issue list --repo <group/name> --label agentic-ui --output json\`. Without a project named, use the current repository's.
2. For each issue, take the annotation JSON from the collapsed "Agent context (annotation.json)" block at the end of the description.
3. Find the code and check \`build.commit\` as in steps 3 and 4 for Jira above.
4. Make the change. Leave it on the current branch; don't commit, push or open a merge request unless the developer asks. If they do open one, add "Closes #12" to its description so the issue closes when it merges.
5. Comment on the issue with what you changed (files and a one-line summary): \`glab issue note 12 --repo web/shop --message "\u2026"\`. Leave the issue open for review unless the developer says to close it.
6. Finish with a list of issues and what you changed in each.
`;

// packages/cli/src/init.ts
var AGENTS = ["claude", "cursor", "copilot", "codex", "gemini", "grok"];
function installCommand(pm, packages) {
  switch (pm) {
    case "pnpm":
      return ["pnpm", ["add", "-D", ...packages]];
    case "yarn":
      return ["yarn", ["add", "-D", ...packages]];
    case "bun":
      return ["bun", ["add", "-d", ...packages]];
    case "npm":
      return ["npm", ["install", "-D", ...packages]];
  }
}
var defaultRun = (command, args, cwd) => new Promise((resolve, reject) => {
  const child = spawn(command, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  child.on("error", reject);
  child.on("exit", (code) => code === 0 ? resolve() : reject(new Error(`${command} exited with code ${code}`)));
});
var posix = (p) => p.split(path4.sep).join("/");
async function runInit(options) {
  const extension = options.extension === true;
  const standalone = options.standalone === true && !extension;
  const project = detectProject(path4.resolve(options.cwd), { extension });
  const { appDir, root, framework, typescript } = project;
  const packages = extension ? EXTENSION_PACKAGES : standalone ? STANDALONE_PACKAGES : packagesFor(framework, project.ui);
  const unknown = (options.agents ?? []).filter((a) => !AGENTS.includes(a));
  if (unknown.length) throw new InitError(`init knows these agents: ${AGENTS.join(", ")}. Not: ${unknown.join(", ")}.`);
  const renamed = standalone ? renameOldPackage(project) : [];
  const agents = /* @__PURE__ */ new Set([...options.agents ?? [], ...options.claude ? ["claude"] : []]);
  const claude = standalone && (agents.size > 0 || hadClaude(project.entry, project.layout));
  const bridge = (standalone ? claude : true) && framework !== "angular";
  const changes = [];
  for (const f of renamed) changes.push({ file: posix(path4.relative(appDir, f)) || ".", action: "updated", note: `imports the package as ${PACKAGE}` });
  const manual = [];
  const show = (file) => posix(path4.relative(appDir, file)) || ".";
  const record = (file, action, note) => changes.push({ file: show(file), action, ...note ? { note } : {} });
  if (standalone && agents.size > 0 && framework === "angular") manual.push("The coding agent connection isn't available for the Angular CLI yet: notes leave by download or Copy.");
  const generate = (file, content, note) => {
    if (!existsSync4(file)) {
      mkdirSync3(path4.dirname(file), { recursive: true });
      writeFileSync3(file, content);
      record(file, "created", note);
      return;
    }
    const now = readFileSync4(file, "utf8");
    if (!now.includes(MARKER)) record(file, "unchanged", "already exists and was not written by init; left as is");
    else if (now === content) record(file, "unchanged");
    else {
      writeFileSync3(file, content);
      record(file, "updated", note);
    }
  };
  const removeOld = (file) => {
    if (existsSync4(file) && readFileSync4(file, "utf8").includes(MARKER)) {
      unlinkSync(file);
      record(file, "removed", "replaced by agentic-ui.start");
    }
  };
  const [cmd, args] = installCommand(project.packageManager, packages);
  const command = `${cmd} ${args.join(" ")}`;
  if (options.install !== false && !standalone) {
    const pkg = JSON.parse(readFileSync4(path4.join(appDir, "package.json"), "utf8"));
    const have = { ...pkg.dependencies, ...pkg.devDependencies };
    if (packages.every((p) => have[p])) {
      record(path4.join(appDir, "package.json"), "unchanged", "packages already installed");
    } else {
      try {
        await (options.run ?? defaultRun)(cmd, args, appDir);
        record(path4.join(appDir, "package.json"), "updated", "installed the dev dependencies");
      } catch (err) {
        throw new InitError(`installing packages failed (${err.message}). Run it yourself: ${command}`);
      }
    }
  }
  let wired = false;
  const missing = packages.filter((p) => !resolvesFrom(appDir, p));
  const docker = options.wire || extension ? [] : dockerNodeModulesVolumes(root, appDir);
  if (extension) {
    if (missing.length > 0) manual.unshift(`Install the bridge so Claude Code can start it: ${command}`);
  } else if (missing.length > 0) {
    manual.unshift(`The app can't resolve ${missing.join(", ")} yet, so init didn't add any code (it would break the dev server and type checks). Install them (${command}), then run init again.`);
  } else if (docker.length > 0) {
    manual.unshift(`${docker.map(show).join(", ")} keeps node_modules in a Docker volume, so a dev server in that container can't see packages installed here and would fail with "Module not found". init didn't add any code. Install the packages inside the container too (for example \`docker compose exec <service> ${command}\`), then run init again with --wire.`);
  } else {
    wired = true;
    const ts = typescript ? "ts" : "js";
    if (framework === "angular") {
      const entry = project.entry;
      generate(path4.join(appDir, "agentic-ui.config.ts"), configFile("ts", "angular"), "which builds get the toolbar, and what it does");
      let configPath = posix(path4.relative(path4.dirname(entry), path4.join(appDir, "agentic-ui.config")));
      if (!configPath.startsWith(".")) configPath = `./${configPath}`;
      generate(path4.join(path4.dirname(entry), "agentic-ui.start.ts"), startModule({ framework, ui: "angular", standalone, configPath }));
      const code = readFileSync4(entry, "utf8");
      if (code.includes("agentic-ui.start")) record(entry, "unchanged");
      else {
        writeFileSync3(entry, `${code.replace(/\s*$/, "\n")}${ANGULAR_HOOK}`);
        record(entry, "updated", "loads the toolbar in builds whose configuration names an environment");
      }
      wireAngular(project, record, manual, show);
    } else wireBuild(project, generate, record, manual, show, standalone);
    if (framework === "vite") {
      const entry = project.entry;
      generate(path4.join(path4.dirname(entry), `agentic-ui.start.${ts}`), startModule({ framework, ui: project.ui, standalone, claude }));
      removeOld(path4.join(path4.dirname(entry), `agentic-ui.dev.${ts}`));
      for (const page of project.entries ?? [entry]) {
        let spec = posix(path4.relative(path4.dirname(page), path4.join(path4.dirname(entry), "agentic-ui.start")));
        if (!spec.startsWith(".")) spec = `./${spec}`;
        const hook = viteHook(spec);
        const code = readFileSync4(page, "utf8");
        if (code.includes("agentic-ui.start")) record(page, "unchanged");
        else if (page === entry && code.includes(OLD_VITE_HOOK.trim())) {
          writeFileSync3(page, code.replace(OLD_VITE_HOOK.trim(), hook.trim()));
          record(page, "updated", "loads the toolbar in builds whose config has it");
        } else {
          writeFileSync3(page, `${code.replace(/\s*$/, "\n")}${hook}`);
          record(page, "updated", page === entry ? "loads the toolbar in builds whose config has it" : "loads it on this page too");
        }
      }
    } else if (framework === "next") {
      const layout = project.layout;
      const dir = path4.dirname(layout);
      generate(path4.join(dir, `agentic-ui.start.${ts}`), startModule({ framework: "next", ui: "react", standalone, claude }));
      removeOld(path4.join(dir, `agentic-ui.dev.${ts}`));
      generate(path4.join(dir, `agentic-ui-toolbar.${typescript ? "tsx" : "jsx"}`), nextComponent(typescript));
      const code = readFileSync4(layout, "utf8");
      if (code.includes("AgenticUIToolbar")) record(layout, "unchanged");
      else if (!code.includes("</body>")) {
        manual.push(`Add \`import { AgenticUIToolbar } from './agentic-ui-toolbar';\` to ${show(layout)} and render <AgenticUIToolbar /> inside <body>.`);
      } else {
        const withComponent = /^([ \t]*)<\/body>/m.test(code) ? code.replace(/^([ \t]*)<\/body>/m, "$1  <AgenticUIToolbar />\n$1</body>") : code.replace("</body>", "<AgenticUIToolbar /></body>");
        const directive = withComponent.match(/^(?:\s*(['"])use [\w-]+\1;?[ \t]*\n)*/)[0];
        const updated = `${directive}import { AgenticUIToolbar } from './agentic-ui-toolbar';
${withComponent.slice(directive.length)}`;
        writeFileSync3(layout, updated);
        record(layout, "updated", "renders <AgenticUIToolbar /> (nothing in builds without the toolbar)");
      }
    }
  }
  if (!extension && !bridge) return { project, changes, manual, installCommand: command, wired, extension };
  const hadConfig = readConfig(root) !== null;
  const config = await ensureConfig(root);
  record(path4.join(root, ".agentic-ui", "local.json"), hadConfig ? "unchanged" : "created", hadConfig ? void 0 : "bridge port and token (git-ignored)");
  if (!extension) writeEnv();
  function writeEnv() {
    if (framework !== "vite" && framework !== "next") return;
    const envFile = path4.join(appDir, ".env.development.local");
    const line = `${envVar(framework)}=${config.port}:${config.token}`;
    const existing = existsSync4(envFile) ? readFileSync4(envFile, "utf8") : void 0;
    const pattern = new RegExp(`^${envVar(framework)}=.*$`, "m");
    if (existing === void 0) {
      writeFileSync3(envFile, `# Agentic UI bridge (${MARKER}). Local only; do not commit.
${line}
`, { mode: 384 });
      record(envFile, "created", "bridge port and token for the dev server");
    } else if (existing.includes(line)) {
      record(envFile, "unchanged");
    } else {
      writeFileSync3(envFile, pattern.test(existing) ? existing.replace(pattern, line) : `${existing.replace(/\s*$/, "\n")}${line}
`);
      record(envFile, "updated", "bridge port and token for the dev server");
    }
    ensureIgnored(envFile, appDir, root, record);
  }
  const cli = posix(path4.relative(root, path4.join(appDir, standalone ? "node_modules/@agentic-ui-dev-tool/toolbar/dist/bridge.js" : "node_modules/@agentic-ui/bridge/dist/cli.js")));
  const has = (file) => existsSync4(file) && readFileSync4(file, "utf8").includes('"agentic-ui"');
  const wants = (a, file) => !standalone ? a === "claude" : agents.has(a) || !!file && has(file);
  const withClaude = wants("claude", path4.join(root, ".mcp.json"));
  if (withClaude) registerServer(path4.join(root, ".mcp.json"), { command: "node", args: [cli, "mcp"] }, "Claude Code", record, manual);
  if (wants("copilot", path4.join(root, ".vscode/mcp.json"))) {
    const ws = "${workspaceFolder}";
    mkdirSync3(path4.join(root, ".vscode"), { recursive: true });
    registerServer(path4.join(root, ".vscode/mcp.json"), { type: "stdio", command: "node", args: [`${ws}/${cli}`, "mcp", "--agent", "copilot", "--root", ws] }, "GitHub Copilot (VS Code)", record, manual, "servers");
  }
  for (const a of ["codex", "gemini", "grok"]) {
    if (!standalone || !agents.has(a)) continue;
    try {
      const home = options.home ?? homedir2();
      const r = runSetup(a, { root, running: path4.join(appDir, "node_modules/@agentic-ui-dev-tool/toolbar/dist/bridge.js"), bundled: true, home });
      changes.push({ file: r.target.file.replace(home, "~"), action: r.action, note: `registers the agentic-ui MCP server with ${r.target.label} (your user settings)` });
    } catch (err) {
      manual.push(`${a}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  const connected = [];
  if (withClaude) connected.push("claude");
  if (wants("copilot", path4.join(root, ".vscode/mcp.json"))) connected.push("copilot");
  for (const a of ["codex", "gemini", "grok"]) if (standalone && agents.has(a)) connected.push(a);
  if ((standalone ? wants("cursor") : options.cursor) || existsSync4(path4.join(root, ".cursor"))) {
    connected.push("cursor");
    const ws = "${workspaceFolder}";
    const server = { command: "node", args: [`${ws}/${cli}`, "mcp", "--agent", "cursor", "--root", ws] };
    mkdirSync3(path4.join(root, ".cursor"), { recursive: true });
    registerServer(path4.join(root, ".cursor/mcp.json"), server, "Cursor", record, manual);
  }
  if (withClaude) writeSkill(path4.join(root, ".claude/skills/fix-ui-annotations/SKILL.md"), SKILL, "Claude Code skill", record);
  if (withClaude) writeSkill(path4.join(root, ".claude/skills/agentic-ui-pair/SKILL.md"), PAIR_SKILL, "/agentic-ui-pair in Claude Code: pairs the toolbar with that session", record);
  return { project, changes, manual, installCommand: command, wired, extension, ...standalone ? { agents: connected } : {} };
}
function writeSkill(file, content, note, record) {
  if (!existsSync4(file)) {
    mkdirSync3(path4.dirname(file), { recursive: true });
    writeFileSync3(file, content);
    record(file, "created", note);
  } else if (readFileSync4(file, "utf8").includes(MARKER) && readFileSync4(file, "utf8") !== content) {
    writeFileSync3(file, content);
    record(file, "updated", note);
  } else {
    record(file, "unchanged");
  }
}
var PACKAGE = "@agentic-ui-dev-tool/toolbar";
var OLD_PACKAGE = ["@agentic-ui", "toolbar"].join("/");
function renameOldPackage(project) {
  if (OLD_PACKAGE === PACKAGE) return [];
  const { appDir, root } = project;
  const files = /* @__PURE__ */ new Set();
  for (const dir of [appDir, root]) {
    for (const name of readdirSync2(dir)) if (/^(vite|next|webpack|agentic-ui)\.config\.[cm]?[jt]s$/.test(name)) files.add(path4.join(dir, name));
    for (const f of [".mcp.json", ".cursor/mcp.json", ".vscode/mcp.json"]) files.add(path4.join(dir, f));
  }
  for (const f of [project.entry, project.layout]) {
    if (!f) continue;
    for (const x of ["ts", "js"]) files.add(path4.join(path4.dirname(f), `agentic-ui.start.${x}`));
  }
  const changed = [];
  for (const f of files) {
    if (!existsSync4(f)) continue;
    const text = readFileSync4(f, "utf8");
    const next = text.replace(new RegExp(`${OLD_PACKAGE.replace(/[/.-]/g, "\\$&")}(?![\\w-])`, "g"), PACKAGE);
    if (next !== text) {
      writeFileSync3(f, next);
      changed.push(f);
    }
  }
  return changed;
}
function hadClaude(entry, layout) {
  const dirs = [entry, layout].filter((f) => !!f).map((f) => path4.dirname(f));
  return dirs.some((d) => ["ts", "js"].some((x) => {
    const f = path4.join(d, `agentic-ui.start.${x}`);
    return existsSync4(f) && readFileSync4(f, "utf8").includes(`${PACKAGE}/claude`);
  }));
}
var ENV_DEFINE = "__AGENTIC_UI_ENV__";
function wireAngular(project, record, manual, show) {
  const { file, project: name } = project.angular;
  const text = readFileSync4(file, "utf8");
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    manual.push(`${show(file)} isn't plain JSON (comments?), so init left it alone. In ${name}'s build, add "define": { "${ENV_DEFINE}": "''" } to the options, and "define": { "${ENV_DEFINE}": "'development'" } and { "${ENV_DEFINE}": "'staging'" } to those configurations.`);
    return;
  }
  const build = json.projects[name].architect.build;
  build.options ??= {};
  build.configurations ??= {};
  const base = { ...build.options.define };
  build.options.define = { ...base, [ENV_DEFINE]: "''" };
  let added = false;
  if (!build.configurations.staging) {
    const prod = build.configurations.production ?? {};
    build.configurations.staging = { ...prod, optimization: { scripts: false, styles: true, fonts: true } };
    delete build.configurations.staging.define;
    added = true;
  } else if (build.configurations.staging.optimization === true || build.configurations.staging.optimization?.scripts === true) {
    manual.push(`${name}'s "staging" configuration minifies scripts, so notes won't name Angular components. Set "optimization": { "scripts": false, "styles": true, "fonts": true } there for names and files.`);
  }
  for (const [conf, env] of [["development", "development"], ["staging", "staging"]]) {
    const c = build.configurations[conf];
    if (!c) continue;
    c.define = { ...base, ...c.define, [ENV_DEFINE]: `'${env}'` };
  }
  for (const [conf, c] of Object.entries(build.configurations)) {
    if (conf !== "development" && conf !== "staging" && c.define && !(ENV_DEFINE in c.define)) c.define = { ...c.define, [ENV_DEFINE]: "''" };
  }
  const next = `${JSON.stringify(json, null, 2)}
`;
  if (next === text) {
    record(file, "unchanged");
    return;
  }
  writeFileSync3(file, next);
  record(file, "updated", added ? 'adds a "staging" configuration, and sets the environment the toolbar reads per configuration' : "sets the environment the toolbar reads per configuration");
}
function addImports(code, lines) {
  const imports = [...code.matchAll(/^(?:import\s[^;]*?from\s*['"][^'"]+['"];?|const\s+[^=]+=\s*require\(['"][^'"]+['"]\);?)[ \t]*$/gm)];
  const last = imports[imports.length - 1];
  if (!last) return `${lines.join("\n")}
${code}`;
  const at = last.index + last[0].length;
  return `${code.slice(0, at)}
${lines.join("\n")}${code.slice(at)}`;
}
function wireBuild(project, generate, record, manual, show, standalone = false) {
  const plugin = pluginImport(project.framework === "next" ? "next" : "vite", standalone);
  const { appDir, framework } = project;
  const names = framework === "vite" ? ["vite.config.ts", "vite.config.mts", "vite.config.js", "vite.config.mjs", "vite.config.cjs"] : ["next.config.ts", "next.config.mjs", "next.config.js", "next.config.cjs"];
  const found = names.map((n) => path4.join(appDir, n)).find((f) => existsSync4(f));
  const typeModule = (() => {
    try {
      return JSON.parse(readFileSync4(path4.join(appDir, "package.json"), "utf8")).type === "module";
    } catch {
      return false;
    }
  })();
  const bundlerFile = found ?? (framework === "next" ? path4.join(appDir, "next.config.mjs") : void 0);
  if (!bundlerFile) {
    manual.push(`Found no vite.config. Add \`agenticUI({ config: uiConfig })\` from '${plugin}' to your Vite plugins, with \`import uiConfig from './agentic-ui.config'\`.`);
    return;
  }
  const ext = path4.extname(bundlerFile);
  const kind = ext === ".ts" || ext === ".mts" ? "ts" : ext === ".cjs" || ext === ".js" && framework === "next" && !typeModule ? "cjs" : "esm";
  const configName = kind === "ts" ? "agentic-ui.config.ts" : kind === "cjs" ? "agentic-ui.config.cjs" : "agentic-ui.config.mjs";
  generate(path4.join(appDir, configName), configFile(kind), "which builds get the toolbar, and what it does");
  const configImport = kind === "ts" ? "import uiConfig from './agentic-ui.config';" : kind === "cjs" ? "const uiConfig = require('./agentic-ui.config.cjs');" : "import uiConfig from './agentic-ui.config.mjs';";
  if (!found) {
    writeFileSync3(bundlerFile, `// ${MARKER}.
import { withAgenticUI } from '${plugin}';
${configImport}

export default withAgenticUI({}, { config: uiConfig });
`);
    record(bundlerFile, "created", "reads agentic-ui.config at build time");
    return;
  }
  const code = readFileSync4(bundlerFile, "utf8");
  if (framework === "vite") {
    const older = `agenticUI({ config: uiConfig })`;
    if (code.includes(older) && code.includes(configImport)) {
      const next3 = code.replace(older, "agenticUI()").replace(new RegExp(`^${configImport.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ 	]*\\r?\\n`, "m"), "");
      writeFileSync3(bundlerFile, next3);
      record(bundlerFile, "updated", "agenticUI() now finds agentic-ui.config itself");
      return;
    }
    if (code.includes("agenticUI(")) {
      record(bundlerFile, "unchanged");
      return;
    }
    if (kind === "cjs" || (code.match(/plugins\s*:\s*\[/g) ?? []).length !== 1) {
      manual.push(`Add \`agenticUI()\` to the plugins in ${show(bundlerFile)}, with \`import { agenticUI } from '${plugin}';\`. It reads ${configName} by itself.`);
      return;
    }
    let next2 = code.replace(/plugins\s*:\s*\[/, (m) => `${m}agenticUI(), `);
    next2 = addImports(next2, [`import { agenticUI } from '${plugin}';`]);
    writeFileSync3(bundlerFile, next2);
    record(bundlerFile, "updated", "adds the agenticUI plugin, which reads agentic-ui.config");
    if (code.includes("agenticSource(")) manual.push(`${show(bundlerFile)} also has agenticSource(); agenticUI() adds the same source attributes, so remove agenticSource().`);
    return;
  }
  if (code.includes("withAgenticUI(")) {
    record(bundlerFile, "unchanged");
    return;
  }
  const exportRe = kind === "cjs" ? /^module\.exports\s*=\s*/m : /^export\s+default\s+/m;
  if ((code.match(new RegExp(exportRe.source, "gm")) ?? []).length !== 1) {
    manual.push(`Wrap the config exported from ${show(bundlerFile)} in \`withAgenticUI(yourConfig, { config: uiConfig })\` from '${plugin}', with \`${configImport}\`.`);
    return;
  }
  const wrapped = kind === "cjs" ? `module.exports = withAgenticUI(nextConfigWithoutAgenticUI, { config: uiConfig });` : `export default withAgenticUI(nextConfigWithoutAgenticUI, { config: uiConfig });`;
  let next = `${code.replace(exportRe, "const nextConfigWithoutAgenticUI = ").replace(/\s*$/, "\n")}
// Agentic UI toolbar: reads agentic-ui.config at build time (${MARKER}).
${wrapped}
`;
  next = addImports(next, [kind === "cjs" ? `const { withAgenticUI } = require('${plugin}');` : `import { withAgenticUI } from '${plugin}';`, configImport]);
  writeFileSync3(bundlerFile, next);
  record(bundlerFile, "updated", "wraps the config in withAgenticUI, which reads agentic-ui.config");
}
function registerServer(file, server, agent, record, manual, key = "mcpServers") {
  let mcp = {};
  if (existsSync4(file)) {
    try {
      mcp = JSON.parse(readFileSync4(file, "utf8"));
    } catch {
      const dir = path4.basename(path4.dirname(file));
      manual.push(`${dir.startsWith(".") ? `${dir}/` : ""}${path4.basename(file)} isn't valid JSON, so init left it alone. Add this server under "${key}": "agentic-ui": ${JSON.stringify(server)}`);
      return;
    }
  }
  if (JSON.stringify(mcp[key]?.["agentic-ui"]) === JSON.stringify(server)) {
    record(file, "unchanged");
    return;
  }
  const existed = existsSync4(file);
  mcp[key] = { ...mcp[key], "agentic-ui": server };
  writeFileSync3(file, `${JSON.stringify(mcp, null, 2)}
`);
  record(file, existed ? "updated" : "created", `registers the agentic-ui MCP server with ${agent}`);
}
function ensureIgnored(file, appDir, root, record) {
  const gitignore = path4.join(appDir, ".gitignore");
  const inGit = existsSync4(path4.join(root, ".git"));
  let ignored;
  if (inGit) {
    ignored = spawnSync("git", ["check-ignore", "-q", file], { cwd: appDir }).status === 0;
  } else {
    ignored = !existsSync4(gitignore) || /^\s*(\*\.local|\.env\*?\.local|\.env\.development\.local)\s*$/m.test(readFileSync4(gitignore, "utf8"));
  }
  if (ignored) return;
  const before = existsSync4(gitignore) ? readFileSync4(gitignore, "utf8") : "";
  writeFileSync3(gitignore, `${before.replace(/\s*$/, before ? "\n\n" : "")}# Local env files (hold the agentic-ui bridge token)
.env*.local
`);
  record(gitignore, before ? "updated" : "created", "ignores .env*.local");
}
function resolvesFrom(appDir, pkg) {
  for (let dir = appDir; ; dir = path4.dirname(dir)) {
    if (existsSync4(path4.join(dir, "node_modules", pkg, "package.json"))) return true;
    if (path4.dirname(dir) === dir) return false;
  }
}
function dockerNodeModulesVolumes(root, appDir) {
  const found = /* @__PURE__ */ new Set();
  for (const dir of /* @__PURE__ */ new Set([appDir, root])) {
    let names;
    try {
      names = readdirSync2(dir);
    } catch {
      continue;
    }
    for (const name of names) {
      if (!/^(docker-)?compose([.-][\w.-]+)?\.ya?ml$/.test(name)) continue;
      const file = path4.join(dir, name);
      if (/^\s*-\s*["']?(?:[^"'\s]*:)?\/?[^"'\s]*\/node_modules["']?\s*$/m.test(readFileSync4(file, "utf8"))) found.add(file);
    }
  }
  return [...found];
}

// packages/cli/src/standalone.ts
var HELP = `agentic-ui <command>

Commands:
  init [--agent <names>] [--claude] [--wire]
                  Set up the Agentic UI toolbar in this app (React, Vue or Svelte on Vite,
                  Next.js App Router, Angular CLI): writes agentic-ui.config, adds the
                  build plugin (or angular.json defines), and loads the toolbar in
                  builds whose config has it (staging by default).
                  --agent: also connect coding agents in development (npm run dev):
                  notes, and testers' notes you import, go to them with one click.
                  Any of ${AGENTS.join(", ")}, comma-separated
                  (e.g. --agent codex,cursor). --claude is --agent claude.
                  Staging and production builds never get the connection.
                  --wire: hook it in even if Docker keeps node_modules in a volume
                  (after installing the package in the container)

Run it in your app's folder (the one with package.json).`;
var LABEL = { claude: "Claude Code", cursor: "Cursor", copilot: "GitHub Copilot (VS Code)", codex: "Codex", gemini: "Gemini CLI", grok: "Grok" };
function agentSteps(a) {
  switch (a) {
    case "claude":
      return `Claude Code: start it in this folder and allow the agentic-ui server it asks about.
    For notes to reach it as they're sent, start it with:
      claude --dangerously-load-development-channels server:agentic-ui
    Pair: type /agentic-ui-pair in the session, then Pair agent on the toolbar.`;
    case "cursor":
      return `Cursor: open this folder and turn on the agentic-ui server (Settings > MCP).
    Pair: ask the agent to "pair the toolbar", then Pair agent on the toolbar.`;
    case "copilot":
      return `GitHub Copilot: open this folder in VS Code and start the agentic-ui server
    (.vscode/mcp.json), in agent mode. Pair: ask it to "pair the toolbar".`;
    default:
      return `${LABEL[a]}: restart it in this folder (it reads your user settings).
    Pair: ask it to "pair the toolbar", then Pair agent on the toolbar.`;
  }
}
function report(r) {
  const { project } = r;
  const name = projectName(project);
  console.log(`
Agentic UI toolbar: set up ${/^[AEIOU]/.test(name) ? "an" : "a"} ${name} app in ${project.appDir}
`);
  for (const c of r.changes) console.log(`  ${c.action.padEnd(9)} ${c.file}${c.note ? `  (${c.note})` : ""}`);
  if (r.manual.length > 0) {
    console.log("\nTo do by hand:");
    for (const m of r.manual) console.log(`  - ${m}`);
  }
  if (!r.wired) {
    console.log("\nThe toolbar is not hooked into the app yet: do the steps above, then run init again.\n");
    return;
  }
  const config = r.changes.find((c) => /^agentic-ui\.config\./.test(c.file))?.file ?? "agentic-ui.config";
  const agents = r.agents ?? [];
  console.log(`
Next:
  1. Build for staging: ${stagingBuild(project)}.
  2. Open the staging site with ?feedback=on, press Alt+Shift+A and click an element.
     Notes has the download buttons; ?feedback=off hides the toolbar again.
  3. A production build contains none of it. It's also in development (npm run dev).

${agents.length ? `Coding agents, in development (npm run dev):
${agents.map((a) => `  - ${agentSteps(a)}`).join("\n")}
  Then leave a note (or import a tester's) and click Send on the bar, or Add & send.
  Only Claude Code starts on notes as they arrive; ask the others to "fix my UI notes"
  (say "keep going" and they watch for more).

` : `Coding agents in development: connect one with npx agentic-ui init --agent <name>
(${AGENTS.join(", ")}), then click Pair agent on the toolbar.

`}${config} decides which builds get the toolbar and what it does.
`);
}
async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "init") {
    const at = rest.findIndex((a) => a === "--agent" || a === "--agents" || a.startsWith("--agent="));
    const value = at < 0 ? void 0 : rest[at].includes("=") ? rest[at].split("=")[1] : rest[at + 1];
    if (at >= 0 && (!value || value.startsWith("-"))) throw new InitError(`name the agents: --agent ${AGENTS.join(",")}`);
    const agents = value ? value.split(",").map((a) => a.trim().toLowerCase()).filter(Boolean) : [];
    report(await runInit({ cwd: process.cwd(), standalone: true, install: false, wire: rest.includes("--wire"), claude: rest.includes("--claude"), agents }));
    return;
  }
  console.log(HELP);
  process.exitCode = cmd === void 0 || cmd === "--help" || cmd === "-h" ? 0 : 1;
}
main().catch((err) => {
  console.error(`agentic-ui: ${err instanceof InitError ? err.message : err instanceof Error ? err.stack : String(err)}`);
  process.exit(1);
});
