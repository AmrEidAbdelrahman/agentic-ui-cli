# @agentic-ui/toolbar

The Agentic UI toolbar, built into your app: testers and clients leave notes on elements of a running build, with screenshots, and download them as a PDF, spreadsheet, web page, Markdown or JSON. One config file decides which builds get it (staging, say) and what it can do. Production builds contain none of it.

It works with [@agentic-ui/build-plugin](https://github.com/AmrEidAbdelrahman/agentic-ui-build), which reads the config at build time.

## 1. Install

```sh
npm i -D "@agentic-ui/toolbar@github:AmrEidAbdelrahman/agentic-ui-toolbar#v0.1.0" \
         "@agentic-ui/build-plugin@github:AmrEidAbdelrahman/agentic-ui-build#v0.3.0"
```

Pin the tags so `npm ci` stays reproducible. pnpm and yarn take the same specs. For a private repository, the machine (and CI) needs git access to it.

## 2. Add the config

`agentic-ui.config.ts`, next to `package.json`:

```ts
import { defineConfig } from '@agentic-ui/toolbar/config';

export default defineConfig({
  // Builds that get the toolbar. Any other build contains none of it.
  environments: ['staging'],
  // Who sees it. Default outside development: only after ?feedback=on (remembered per browser).
  // access: { mode: 'passcode' },   // and set AGENTIC_UI_PASSCODE when building
  features: { screenshots: true },
  // Ticket fields on notes (optional):
  // fields: { types: ['Bug', 'Change'], severities: ['Blocker', 'Major', 'Minor'] },
  // Elements whose content never goes in a note or screenshot:
  // privacy: { mask: ['[data-private]'] },
});
```

Using a `next.config.mjs` or `.js`? Name it `agentic-ui.config.mjs` (or `.cjs` with `require` for a CommonJS `next.config.js`).

## 3. Add the build plugin

**Vite** (`vite.config.ts`):

```ts
import { agenticUI } from '@agentic-ui/build-plugin/vite';
import uiConfig from './agentic-ui.config';

export default defineConfig({ plugins: [agenticUI({ config: uiConfig }), react()] });
```

**Next.js** (`next.config.ts`; same idea in `.mjs`):

```ts
import { withAgenticUI } from '@agentic-ui/build-plugin/next';
import uiConfig from './agentic-ui.config';

const nextConfig = { /* yours */ };
export default withAgenticUI(nextConfig, { config: uiConfig });
```

## 4. Start the toolbar

`src/agentic-ui.start.ts` (for Next.js, put it in `app/`):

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

Load it only where the build has the toolbar.

**Vite**: at the end of your entry (`src/main.tsx`):

```ts
if (typeof __AGENTIC_UI__ !== 'undefined' && __AGENTIC_UI__) void import('./agentic-ui.start').then((m) => m.start());
```

**Next.js**: a client component, rendered inside `<body>` in the root layout:

```tsx
'use client';
import { useEffect } from 'react';

export function AgenticUIToolbar() {
  useEffect(() => {
    if (typeof __AGENTIC_UI__ !== 'undefined' && __AGENTIC_UI__) {
      let stop: (() => void) | undefined;
      void import('./agentic-ui.start').then((m) => { stop = m.start().destroy; });
      return () => stop?.();
    }
  }, []);
  return null;
}
```

Where `__AGENTIC_UI__` is false, the bundler drops the import, so the toolbar isn't in the build at all.

## 5. Build for staging

```sh
APP_ENV=staging npm run build        # Next.js, or any setup
vite build --mode staging            # Vite, alternatively
```

Open the staging site with `?feedback=on`. Press **Alt+Shift+A**, click an element, write a note. **Notes** lists them, with the download buttons. `?feedback=off` hides the toolbar again in that browser.

Check that a plain production build has none of it: search the build output for `agentic-ui-toolbar`. You should find nothing.

## Variables

They override the config per build:

| Variable | Does |
|---|---|
| `AGENTIC_UI_ENABLED=true\|false` | Forces the toolbar in or out of this build |
| `AGENTIC_UI_ENV=staging` | The environment, over `APP_ENV` |
| `AGENTIC_UI_ACCESS=open\|url-flag\|passcode` | Who sees it |
| `AGENTIC_UI_PASSCODE=…` | The passcode; only its hash reaches the page |
| `AGENTIC_UI_FEATURES=screenshots,-areaNotes` | Turns features on, or off with `-` |
| `AGENTIC_UI_BADGE=QA` or `off` | Label on the bar (default: the environment's name) |
| `AGENTIC_UI_VERSION=…` | Build version shown in notes |

A typo in the config stops the build and names the setting. The full list of settings is in the build plugin's README.

## Good to know

- **Access isn't security.** `?feedback=on` and the passcode keep casual visitors out, but anything checked in the page can be got round. Put staging behind a login if it holds anything private. Nothing in the config may be secret: it ends up in the page.
- **Notes stay in the tester's browser** (localStorage) until downloaded or copied. Sending them to Jira, Azure DevOps, GitHub and others isn't in this package yet.
- **Screenshots are drawn from the page**, with no browser prompt. They're close but not pixel-exact; images from other sites without CORS can come out blank. Form fields and `privacy.mask` elements are painted over.
- **Not in this package yet:** flow recording, replay, console errors and failed requests in notes, Improve. Turning them on warns at build time that they have no effect.
- **Docker:** if `node_modules` lives in a container volume, install inside the container too.
