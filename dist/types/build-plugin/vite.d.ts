import type { Plugin } from 'vite';
import { type AgenticUIOptions } from './config.js';
import { type SourceAttributeOptions } from './transform.js';
export type { SourceAttributeOptions } from './transform.js';
export type { AgenticUIOptions, AgenticUIConfig, ResolvedConfig } from './config.js';
/**
 * Vite plugin. Runs before other plugins, so it sees the JSX as written.
 *
 * ```ts
 * import { agenticSource } from '@agentic-ui/build-plugin/vite';
 * export default defineConfig({ plugins: [agenticSource({ enabled: process.env.APP_ENV === 'staging' }), react()] });
 * ```
 */
export declare function agenticSource(options?: SourceAttributeOptions): Plugin;
export default agenticSource;
/** Config files agenticUI() looks for in the project root, in this order. */
export declare const CONFIG_FILES: string[];
/**
 * The toolbar's package config for this build, plus source attributes. Reads agentic-ui.config
 * from the project root (or `options.config`), and AGENTIC_UI_* from the environment and Vite's
 * .env files for the mode, and gives the page `__AGENTIC_UI__`. Bad config stops the build.
 *
 * ```ts
 * import { agenticUI } from '@agentic-ui/build-plugin/vite';
 * export default defineConfig({ plugins: [agenticUI(), react()] });
 * ```
 * `vite build --mode staging` (or APP_ENV=staging) builds for staging.
 */
export declare function agenticUI(options?: AgenticUIOptions): Plugin;
