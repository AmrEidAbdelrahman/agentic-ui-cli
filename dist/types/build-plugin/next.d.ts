import type { SourceAttributeOptions } from './transform.js';
import { type AgenticUIOptions } from './config.js';
export type { SourceAttributeOptions } from './transform.js';
type WebpackConfig = {
    module?: {
        rules?: unknown[];
    };
    [key: string]: unknown;
};
type WebpackContext = {
    dev: boolean;
    dir: string;
    [key: string]: unknown;
};
type TurbopackRules = Record<string, unknown>;
export interface NextConfig {
    webpack?: ((config: WebpackConfig, context: WebpackContext) => WebpackConfig) | null;
    turbopack?: {
        rules?: TurbopackRules;
        [key: string]: unknown;
    };
    compiler?: {
        define?: Record<string, unknown>;
        [key: string]: unknown;
    };
    [key: string]: unknown;
}
type NextConfigFn = (phase: string, ctx: {
    defaultConfig: NextConfig;
}) => NextConfig | Promise<NextConfig>;
/**
 * Wraps a Next.js config. Works with webpack and Turbopack builds.
 *
 * ```js
 * import { withAgenticSource } from '@agentic-ui/build-plugin/next';
 * export default withAgenticSource(nextConfig, { enabled: process.env.APP_ENV === 'staging' });
 * ```
 */
export declare function withAgenticSource(config: NextConfig, options?: SourceAttributeOptions): NextConfig;
export declare function withAgenticSource(config: NextConfigFn, options?: SourceAttributeOptions): NextConfigFn;
/**
 * The toolbar's package config for this build, plus source attributes. Reads AGENTIC_UI_*
 * and APP_ENV (Next loads .env files first) and gives the page `__AGENTIC_UI__`.
 * `next dev` is the development environment; `next build` is production unless
 * AGENTIC_UI_ENV or APP_ENV says otherwise, e.g. APP_ENV=staging.
 *
 * ```ts
 * // next.config.ts
 * import { withAgenticUI } from '@agentic-ui/build-plugin/next';
 * import uiConfig from './agentic-ui.config';
 * export default withAgenticUI(nextConfig, { config: uiConfig });
 * ```
 */
export declare function withAgenticUI<C extends object = NextConfig>(config?: C | ((phase: string, ctx: {
    defaultConfig: any;
}) => C | Promise<C>), // eslint-disable-line @typescript-eslint/no-explicit-any
options?: AgenticUIOptions): (phase: string, ctx: {
    defaultConfig: any;
}) => Promise<C>;
export default withAgenticSource;
