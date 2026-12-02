/** Elements left out of the replay: a grey box of the same size stands in. */
export declare const REPLAY_BLOCK_SELECTOR = "agentic-ui-toolbar, [data-private], .data-private, [data-agentic-ui-ignore]";
export type ReplayEvent = {
    type: number;
    timestamp: number;
    data: unknown;
};
/**
 * Starts recording: every event goes to `emit`, the first ones a full snapshot of the page.
 * `mask`: more selectors to leave out. Returns the stop function, or null when rrweb can't
 * record this page.
 */
export declare function recordPage(emit: (e: ReplayEvent) => void, opts?: {
    mask?: string[];
}): (() => void) | null;
