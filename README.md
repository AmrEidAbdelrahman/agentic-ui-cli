# @agentic-ui/toolbar

The Agentic UI toolbar, built into your app: testers and clients leave notes on elements of a running build, with screenshots, and download them as a PDF, spreadsheet, web page, Markdown or JSON. One config file decides which builds get it (staging, say) and what it can do. Production builds contain none of it.

One install has everything: the toolbar, its build plugin for Vite, Next.js and webpack, and `agentic-ui init`, which sets it up.

## 1. Install

```sh
npm i -D "@agentic-ui/toolbar@github:AmrEidAbdelrahman/agentic-ui-cli#v0.2.1"
```

Pin the tag so `npm ci` stays reproducible. pnpm and yarn take the same spec. For a private repository, the machine (and CI) needs git access to it.

## 2. Set it up

In your app's folder (the one with `package.json`):

```sh
npx agentic-ui init
```

For a React app on Vite or the Next.js App Router, it:

- writes `agentic-ui.config.ts`: which builds get the toolbar, and what it does;
- adds the build plugin to `vite.config` or `next.config`;
- writes `agentic-ui.start.ts`, and loads it from your entry (Vite) or a client component in the root layout (Next.js), only in builds whose config has the toolbar.

What it can't edit safely, it lists as a step to do by hand. Running it again changes nothing.

## 3. Build for staging

```sh
APP_ENV=staging npm run build        # Next.js, or any setup
vite build --mode staging            # Vite, alternatively
```

Open the staging site with `?feedback=on`. Press **Alt+Shift+A**, click an element, write a note. **Notes** lists them, with the download buttons. `?feedback=off` hides the toolbar again in that browser.

A plain production build has none of it: search its output for `agentic-ui-toolbar` and you'll find nothing.

## The config

`agentic-ui.config.ts`, as init writes it:

```ts
import { defineConfig } from '@agentic-ui/toolbar/config';

export default defineConfig({
  environments: ['development', 'staging'],
  // access: { mode: 'passcode' },   // default outside development: only after ?feedback=on
  features: { screenshots: true, sourceInfo: true },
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
import { agenticUI } from '@agentic-ui/toolbar/vite';

// Finds agentic-ui.config.ts in the project root by itself (Vite 6.1 or later).
export default defineConfig({ plugins: [agenticUI(), react()] });
```

Next.js:

```ts
import { withAgenticUI } from '@agentic-ui/toolbar/next';
import uiConfig from './agentic-ui.config';

export default withAgenticUI(nextConfig, { config: uiConfig });
```

webpack: `new AgenticUIPlugin({ config })` from `@agentic-ui/toolbar/webpack`.

**Start module** (`agentic-ui.start.ts`):

```ts
/// <reference types="@agentic-ui/toolbar/config" />
import { start as startToolbar } from '@agentic-ui/toolbar';
import { attributes } from '@agentic-ui/toolbar/attributes';
import { react } from '@agentic-ui/toolbar/react';
import { clipboard } from '@agentic-ui/toolbar/clipboard';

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

In Next.js, put that in a `useEffect` of a `'use client'` component rendered inside `<body>`.

## Good to know

- **Access isn't security.** `?feedback=on` and the passcode keep casual visitors out, but anything checked in the page can be got round. Put staging behind a login if it holds anything private. Nothing in the config may be secret: it ends up in the page.
- **Notes stay in the tester's browser** (localStorage) until downloaded or copied. Sending them to Jira, Azure DevOps, GitHub and others isn't in this package yet.
- **Screenshots are drawn from the page**, with no browser prompt. They're close but not pixel-exact; images from other sites without CORS can come out blank. Form fields and `privacy.mask` elements are painted over.
- **Not in this package yet:** flow recording, replay, console errors and failed requests in notes, Improve, and the Claude Code bridge (that's the full `@agentic-ui/cli`). Turning them on warns at build time that they have no effect.
- **Docker:** if `node_modules` lives in a container volume, install inside the container too.
