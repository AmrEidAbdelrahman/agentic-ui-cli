import { type ResolvedConfig } from './config.js';
import { type Journey } from './journey.js';
import { type PageProblem, type ProblemLog } from './problems.js';
import type { InitOptions, ToolbarController } from './toolbar.js';
export interface Started {
    /** The toolbar once it's on the page; null while access is pending or when it's off. */
    readonly toolbar: ToolbarController | null;
    destroy(): void;
}
/**
 * Mounts the toolbar as the config says. `extras` are the app's adapters and handlers
 * (and any other `init` option); the config wins where both set something.
 *
 * ```ts
 * import { start } from '@agentic-ui-dev-tool/toolbar';
 * start(__AGENTIC_UI__, { adapters: [react()], handlers: [clipboard()] });
 * ```
 */
export declare function start(input: ResolvedConfig | string | false | null | undefined, extras?: InitOptions): Started;
/** The `init` options for a config. Exported for tests and for hosts that mount it themselves. */
export declare function toolbarOptions(config: ResolvedConfig, extras?: InitOptions, runtime?: {
    problems?: ProblemLog | null;
    journey?: Journey | null;
    toolbar?: () => ToolbarController | null;
}): InitOptions;
/** For a new note: the last errors and failed requests of the last 5 minutes, newest last. */
export declare function recentProblems(list: readonly PageProblem[], errors: boolean, requests: boolean, now?: number): {
    errors?: {
        message: string;
        source?: string | undefined;
        count: number;
        secondsAgo: number;
    }[] | undefined;
    requests?: {
        url: string;
        status: number;
        kind: string;
        secondsAgo: number;
    }[] | undefined;
};
/**
 * Whether this visitor gets the toolbar. "url-flag": `?feedback=on` turns it on in this
 * browser, `?feedback=off` turns it off. "passcode": the same, after the passcode; a new
 * passcode asks again. This keeps visitors out, it isn't security: anything checked in the
 * page can be got round. Put staging behind a login if it holds anything private.
 */
export declare function allowed(access: ResolvedConfig['access']): Promise<boolean>;
