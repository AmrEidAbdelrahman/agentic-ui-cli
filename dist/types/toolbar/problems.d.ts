import { type FlowCounts, type FlowEvent, type FlowEventKind } from '../core/index.js';
/** One problem, as the page saw it. */
export interface PageProblem {
    /** 1, 2, 3… in the order they happened in this tab. */
    seq: number;
    /** When, in ms since the epoch (the last time, for one that repeated). */
    at: number;
    kind: FlowEventKind;
    message: string;
    /** File and line, e.g. `cart.js:42`. */
    source?: string;
    request?: {
        method: string;
        url: string;
        status: number | null;
    };
    /** The page's path when it happened. */
    page: string;
    /** The same problem again right after, counted instead of listed. */
    count: number;
}
export interface ProblemLog {
    /** Every problem kept, oldest first. */
    list(): PageProblem[];
    /** Called after each new problem. Returns the unsubscribe. */
    subscribe(fn: () => void): () => void;
    /** Stops catching and restores the page's console, fetch and XMLHttpRequest. */
    dispose(): void;
}
/**
 * Starts catching the page's problems: `console` for errors and warnings, `network` for
 * failed requests. Calling it again returns the log already running.
 */
export declare function watchProblems(opts: {
    console: boolean;
    network: boolean;
}): ProblemLog;
export declare const NO_PROBLEMS: FlowCounts;
/** How many of each kind, counting repeats. */
export declare function problemCounts(list: readonly PageProblem[]): FlowCounts;
/** Problems from `startedAt` on, as a flow's events (time from the start). */
export declare function flowEvents(list: readonly PageProblem[], startedAt: number): FlowEvent[];
