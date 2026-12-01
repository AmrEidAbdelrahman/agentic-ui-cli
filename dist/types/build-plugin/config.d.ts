import { type AgenticUIConfig, type ResolvedConfig } from '../toolbar/config.js';
import type { SourceAttributeOptions } from './transform.js';
export type { AgenticUIConfig, ResolvedConfig } from '../toolbar/config.js';
/** The constant the page reads: the resolved config, or false when this build has no toolbar. */
export declare const DEFINE_NAME = "__AGENTIC_UI__";
export interface AgenticUIOptions {
    /**
     * The declared config: the default export of agentic-ui.config.ts. Vite's agenticUI() loads that
     * file from the project root itself when this is left out. Default: all defaults.
     */
    config?: AgenticUIConfig;
    /**
     * data-source and data-component attributes on elements, so notes name the file and line.
     * On in builds that have the toolbar and `features.sourceInfo`; false turns them off.
     */
    source?: Omit<SourceAttributeOptions, 'enabled'> | false;
    /** Where warnings go. Default console.warn. */
    warn?: (message: string) => void;
}
export declare class AgenticUIConfigError extends Error {
    readonly errors: string[];
    constructor(errors: string[]);
}
/** Resolves the config for this build, or throws with every mistake listed. */
export declare function resolveForBuild(options: AgenticUIOptions, env: Record<string, string | undefined>, fallbackEnvironment: string): ResolvedConfig;
/** The value of __AGENTIC_UI__: false when this build has no toolbar, so the bundler drops it. */
export declare function defineValue(config: ResolvedConfig): ResolvedConfig | false;
/** Whether to add source attributes, and with what options. */
export declare function sourceOptions(options: AgenticUIOptions, config: ResolvedConfig): SourceAttributeOptions | null;
