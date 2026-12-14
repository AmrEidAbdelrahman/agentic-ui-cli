# @agentic-ui-dev-tool/toolbar

The Agentic UI toolbar, built into your app: testers and clients leave notes on elements of a running build, with screenshots, and download them as a PDF, spreadsheet, web page, Markdown or JSON. One config file decides which builds get it (staging, say) and what it can do. Production builds contain none of it.

One install has everything: the toolbar, its build plugin for Vite, Next.js and webpack, and `agentic-ui init`, which sets it up.

## 1. Install

```sh
npm i -D @agentic-ui-dev-tool/toolbar
```

Or `pnpm add -D @agentic-ui-dev-tool/toolbar`, or `yarn add -D @agentic-ui-dev-tool/toolbar`.

**Installed it from GitHub before 0.8.2?** It was called `@agentic-ui/toolbar` then. Swap the package and run init again; it moves your config, start file, build config and agent settings to the new name:

```sh
npm rm @agentic-ui/toolbar && npm i -D @agentic-ui-dev-tool/toolbar && npx agentic-ui init
```

## 2. Set it up

In your app's folder (the one with `package.json`):

```sh
npx agentic-ui init
```

It sets up these apps:

| App | What init does |
|---|---|
| React, Vue or Svelte on **Vite** | adds the build plugin to `vite.config`, loads the toolbar from your entry (`src/main.ts`), and from each page's entry in a multi-page app |
| React on the **Next.js App Router** | wraps `next.config` with the build plugin, renders a small client component in the root layout |
| **Angular CLI** | sets the environment per build configuration in `angular.json` (adding a `staging` one if there's none), loads the toolbar from `src/main.ts` |

Each gets `agentic-ui.config.ts` (which builds get the toolbar, and what it does) and `agentic-ui.start.ts` (starts it with the right adapter). The toolbar is only loaded in builds whose config has it. What init can't edit safely, it lists as a step to do by hand. Running it again changes nothing.

SvelteKit, Nuxt and the Next.js Pages Router aren't set up by init yet; see *Setting it up by hand*.

## 3. Build for staging

```sh
APP_ENV=staging npm run build          # Next.js, or any setup with the build plugin
vite build --mode staging              # Vite, alternatively
ng build --configuration staging       # Angular CLI
```

Open the staging site with `?feedback=on`. Press **Alt+Shift+A**, click an element, write a note. **Notes** lists them, with the download buttons. `?feedback=off` hides the toolbar again in that browser.

A plain production build has none of it: search its output for `agentic-ui-toolbar` and you'll find nothing.

Every note carries the tester's setup, so nobody has to ask "which browser?": browser and OS, screen and window size, language and time zone, dark mode and accessibility settings, connection, how far down the page they were, and the site's pages they visited before (paths only). `features: { deviceInfo: false }` leaves it out.

## Flows and the page's problems

**Problems.** The toolbar catches the page's errors (including `console.error` and unhandled promise rejections), console warnings, and requests that failed or answered 400 and up. They're counted on the bar as they happen. Click a counter for the list, tick the ones that matter and click **Make notes**: each becomes a note with the message, file and line, page and time. Every note also lists the errors and failed requests of the last few minutes. Only the message, file and line, and a request's method, address (without its query string) and status are kept: never bodies or headers.

**Flow.** Click **Flow**, use the app, and add notes as you go: each becomes a numbered step. The page's problems are logged in between. Click again to stop, give it a title and **Save as a note**. The flow is added to Notes (so it's in every download), and `flow-…-replay.html` downloads with it: one file that replays the page in any browser, with the steps and problems marked on its timeline.

The replay records the page itself (its DOM, with rrweb), not the screen: no sharing prompt, nothing outside the page. Typed values are masked, and `privacy.mask` elements show as grey boxes. A flow carries on across page loads in the same tab, for up to 30 minutes. The recorder loads when Flow starts and the player when a flow is saved, so pages where nobody records don't carry them.

`features: { flow: { replay: false } }` keeps flows to steps and problems; `flow: false`, `console: false` and `network: false` turn the parts off.

## A tester's notes on your own copy

A tester downloads their notes as **PDF** or **JSON** (a `.zip` when they have screenshots) and sends you the file. The PDF carries the notes inside it as an attachment, so it imports just like the JSON; PDFs made before 0.6.1 don't, and can't be imported. In your development build, open **Notes** and click **Import › From a file…**: their notes show as pins on the same pages of your local app, in the linked-site colour, with their screenshots and details. They arrive as drafts. With a coding agent connected (below), click **Send to …** on the bar and they go straight to it, with their screenshots. Without it, **Copy** puts them on the clipboard with every detail, ready to paste into any coding agent. Importing the same file again adds nothing twice.

Import is on in development only. `features: { import: true }` offers it in other builds too, and `import: false` turns it off.

## Coding agents, in development

In development builds (`npm run dev`), notes can go straight to your coding agent: the ones you make, and the testers' notes you import. The agent gets each note's element, source file, screenshot and problems, works on it, and its status and replies show on the pin. Claude Code, Cursor, GitHub Copilot (VS Code), Codex, Gemini CLI and Grok are supported.

**Connect the agent** once, in the app's folder:

```sh
npx agentic-ui init --agent claude        # or codex, cursor, copilot, gemini, grok; several: --agent codex,cursor
```

| Agent | What init adds |
|---|---|
| Claude Code | `.mcp.json`, and the skills `/agentic-ui-pair` and `fix-ui-annotations` in `.claude/skills/` |
| Cursor | `.cursor/mcp.json` |
| GitHub Copilot | `.vscode/mcp.json` (agent mode) |
| Codex, Gemini CLI, Grok | the `agentic-ui` server in your user settings (`~/.codex/config.toml`, `~/.gemini/settings.json`, `~/.grok/config.toml`), running a copy of the bridge in `~/.agentic-ui/bin`. It finds the project from the folder the agent starts in. Run init again after updating the package. |

Every agent also gets `.agentic-ui/local.json` and `.env.development.local` (the bridge's port and token, git-ignored), so the dev server can reach it. Restart the agent in the project and allow the `agentic-ui` server.

**Pair with your session.** Click **Pair agent** on the bar. Get a code from the session you're working in: in Claude Code type `/agentic-ui-pair`; in the other agents, ask it to "pair the toolbar". Enter the code and click **Pair**. The toolbar is now paired with that session only: the notes you send go to it and no other session, the bar and its buttons use the agent's name ("Send to Codex"), and the dot is green while it's open. If the session ends, the toolbar says so and sends nothing until you pair with the one you're using. **Disconnect** in the panel forgets the pairing. Without a pairing, notes go to whichever session in the project takes them first.

**Send as you go.** While paired, a new note has **Add & send** (to Claude, Codex…): it's saved and sent right away. **Send to …** on the bar sends the drafts you have, including notes you imported, and each saved note's card can send just that one.

**When the agent starts on them.** Claude Code can start on notes the moment they arrive, if you start it with the channel on:

```sh
claude --dangerously-load-development-channels server:agentic-ui
```

(Channels are a Claude Code research preview; on Team and Enterprise plans an admin must allow them.) The other agents, and Claude Code without the channel, get notes when you ask them to "fix my UI notes"; say "keep going" and they wait for more.

Only development builds can reach an agent: the agent button comes with `features.agent`, which is on in development only, and staging and production builds don't read `.env.development.local`, so they carry no port or token. The bridge listens on 127.0.0.1 only; a pairing's token works only from the page that paired. Not available for the Angular CLI yet. `--claude` still works, as `--agent claude`.

## The config

`agentic-ui.config.ts`, as init writes it:

```ts
import { defineConfig } from '@agentic-ui-dev-tool/toolbar/config';

export default defineConfig({
  environments: ['development', 'staging'],
  // access: { mode: 'passcode' },   // default outside development: only after ?feedback=on
  features: { screenshots: true, sourceInfo: true },
  // features: { flow: { replay: false }, console: true, network: true },
  // fields: { types: ['Bug', 'Change'], severities: ['Blocker', 'Major', 'Minor'] },
  // privacy: { mask: ['[data-private]'] },
});
```

A typo stops the build and names the setting.

| Variable | Does |
|---|---|
| `AGENTIC_UI_ENABLED=true\|false` | Forces the toolbar in or out of this build |
| `AGENTIC_UI_ENV=staging` | The environment, over `APP_ENV` |
| `AGENTIC_UI_ACCESS=open\|url-flag\|passcode` | Who sees it |
| `AGENTIC_UI_PASSCODE=…` | The passcode; only its hash reaches the page |
| `AGENTIC_UI_FEATURES=screenshots,-areaNotes` | Turns features on, or off with `-` |
| `AGENTIC_UI_BADGE=QA` or `off` | Label on the bar (default: the environment's name) |
| `AGENTIC_UI_VERSION=…` | Build version shown in notes |

## Setting it up by hand

If init can't (another framework, an unusual config file), these are the pieces.

**Build plugin**, Vite:

```ts
import { agenticUI } from '@agentic-ui-dev-tool/toolbar/vite';

// Finds agentic-ui.config.ts in the project root by itself (Vite 6.1 or later).
export default defineConfig({ plugins: [agenticUI(), react()] });
```

Next.js:

```ts
import { withAgenticUI } from '@agentic-ui-dev-tool/toolbar/next';
import uiConfig from './agentic-ui.config';

export default withAgenticUI(nextConfig, { config: uiConfig });
```

webpack: `new AgenticUIPlugin({ config })` from `@agentic-ui-dev-tool/toolbar/webpack`.

**Start module** (`agentic-ui.start.ts`):

```ts
/// <reference types="@agentic-ui-dev-tool/toolbar/config" />
import { start as startToolbar } from '@agentic-ui-dev-tool/toolbar';
import { attributes } from '@agentic-ui-dev-tool/toolbar/attributes';
import { react } from '@agentic-ui-dev-tool/toolbar/react';
import { clipboard } from '@agentic-ui-dev-tool/toolbar/clipboard';

export function start() {
  // attributes() first: staging builds are minified, and the build plugin writes the real
  // component names and source files onto the elements.
  return startToolbar(__AGENTIC_UI__, { adapters: [attributes(), react()], handlers: [clipboard()] });
}
```

**Load it** where the build has the toolbar; elsewhere the bundler drops the import:

```ts
if (typeof __AGENTIC_UI__ !== 'undefined' && __AGENTIC_UI__) void import('./agentic-ui.start').then((m) => m.start());
```

In Next.js, put that in a `useEffect` of a `'use client'` component rendered inside `<body>`. In SvelteKit, put it in `src/hooks.client.ts`; in Nuxt, in a client plugin (`plugins/agentic-ui.client.ts`), with `agenticUI()` in `nuxt.config`'s `vite.plugins`.

Use the adapter for your UI library after `attributes()`: `react`, `vue` or `svelte` from `@agentic-ui-dev-tool/toolbar/react`, `/vue` or `/svelte`.

**Angular CLI** has no plugin hook, so it works differently: `angular.json` sets `"define": { "__AGENTIC_UI_ENV__": "'staging'" }` in a configuration (`"''"` in the build's options, so production has none), the entry loads `./agentic-ui.start` when `__AGENTIC_UI_ENV__` is set, and the start module reads the config in the page:

```ts
import { resolveConfig, start as startToolbar } from '@agentic-ui-dev-tool/toolbar';
import { angular } from '@agentic-ui-dev-tool/toolbar/angular';
import { clipboard } from '@agentic-ui-dev-tool/toolbar/clipboard';
import uiConfig from '../agentic-ui.config';

declare const __AGENTIC_UI_ENV__: string;

export function start() {
  const { config, errors } = resolveConfig({ config: uiConfig, env: { AGENTIC_UI_ENV: __AGENTIC_UI_ENV__ } });
  if (errors.length) { console.error(errors.join('\n')); return null; }
  return startToolbar(config, { adapters: [angular()], handlers: [clipboard()] });
}
```

Notes name Angular components and their files when the staging configuration leaves scripts unminified (`"optimization": { "scripts": false, "styles": true, "fonts": true }`), which the `staging` configuration init adds does. On Angular, `AGENTIC_UI_*` variables don't apply, `access.mode: 'passcode'` isn't available, and config mistakes show in the browser console instead of stopping the build.

## Good to know

- **Access isn't security.** `?feedback=on` and the passcode keep casual visitors out, but anything checked in the page can be got round. Put staging behind a login if it holds anything private. Nothing in the config may be secret: it ends up in the page.
- **Notes stay in the tester's browser** (localStorage, and IndexedDB for a flow's replay until it's saved) until downloaded or copied. Sending them to Jira, Azure DevOps, GitHub and others isn't in this package yet.
- **Screenshots are drawn from the page**, with no browser prompt. They're close but not pixel-exact; images from other sites without CORS can come out blank. Form fields and `privacy.mask` elements are painted over.
- **A replay shows the page's text as it was.** Typed values are masked, but text on the page isn't: add `privacy.mask` selectors for anything testers' replays mustn't carry.
- **Not in this package yet:** keeping the last minutes of activity (`features.replay`) and Improve. Turning them on warns at build time that they have no effect.
- **Docker:** if `node_modules` lives in a container volume, install inside the container too.
