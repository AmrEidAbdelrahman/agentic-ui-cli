import { type Annotation } from '../core/index.js';
import { type ProblemLog } from './problems.js';
import type { FlowHost, ToolbarController } from './toolbar.js';
export interface PageFlowOptions {
    /** The page's problems, for the flow's events; null when console and network are off. */
    problems: ProblemLog | null;
    /** Also records the page as a replay. */
    replay: boolean;
    /** The toolbar once it's mounted: the flow's steps are its notes, and the flow is saved to it. */
    toolbar(): ToolbarController | null;
    /** More elements to leave out of the replay (privacy.mask). */
    mask?: string[];
    /** The environment, e.g. "staging", for the flow's note. */
    env?: string;
    /** Adds the host's extras (e.g. build info) to the flow's note. */
    prepare?(a: Annotation): Promise<Annotation>;
}
/** The longest flow. */
export declare const FLOW_MAX_MS: number;
/** The most replay a flow keeps; it stops there. */
export declare const REPLAY_MAX_BYTES: number;
/** "flow-2026-12-02-1405-replay.html" */
export declare function replayFileName(startedAt: number): string;
export declare function pageFlow(o: PageFlowOptions): FlowHost;
