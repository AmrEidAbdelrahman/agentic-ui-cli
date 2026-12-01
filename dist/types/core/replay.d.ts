import type { FlowCounts, FlowEvent } from './types.js';
/** One rrweb event, as recorded. Only the fields read here are typed. */
export interface ReplayEvent {
    type: number;
    timestamp: number;
    data: any;
}
/** The replay in flow.json: `{ replay: { format, events } }`. */
export interface FlowReplay {
    format: 'rrweb';
    /** rrweb's version that recorded it. */
    version: string;
    events: ReplayEvent[];
}
/** A step as the inspector needs it: when (ms from the start), and what the note said. */
export interface ReplayStep {
    step: number;
    t: number;
    id?: string;
    comment?: string;
    selector?: string;
}
/** What `inspectFlow` reads: flow.json, or the file the bridge saves for an agent. */
export interface FlowFile {
    flow?: {
        startedAt?: string;
        durationMs?: number;
        page?: {
            url: string;
            title: string;
        };
        counts?: FlowCounts;
    };
    steps?: Array<{
        id?: string;
        comment?: string;
        flow?: {
            step: number;
            t: number;
        };
        target?: {
            elements?: Array<{
                selector?: string;
            }>;
            element?: {
                selector?: string;
            };
        };
    }>;
    events?: FlowEvent[];
    replay?: FlowReplay;
}
/**
 * The recorder's mark for a real page load: rrweb takes a new snapshot (with a Meta event)
 * for other reasons too, such as starting a new piece, so a Meta alone isn't a page load.
 */
export declare const PAGE_LOAD_TAG = "agentic-ui-page";
interface Node {
    id: number;
    type: number;
    tag?: string;
    attrs: Record<string, string>;
    text?: string;
    children: Node[];
    parent?: Node;
    /** The input's value, from Input events: shown as a value attribute. */
    value?: string;
    checked?: boolean;
}
/** A page rebuilt from a replay, at some moment. */
export declare class ReplayDom {
    private nodes;
    root: Node | null;
    url: string;
    size: {
        width: number;
        height: number;
    } | null;
    apply(e: ReplayEvent): void;
    node(id: number): Node | undefined;
    private build;
    private mutate;
    private add;
    private forget;
}
/** e.g. button[data-testid="apply-filters"] "Apply". */
export declare function describeNode(n: Node | undefined): string;
/** Elements matching a selector, in document order. Null when the selector is beyond the supported subset. */
export declare function querySelectorAll(root: Node | null, sel: string): Node[] | null;
/** The node as HTML, without scripts, styles or SVG paths: what an agent needs to read the page. */
export declare function toHtml(n: Node, indent?: number): string;
/** A moment in the replay worth telling an agent about. */
export interface ReplayMoment {
    /** Ms from the start of the recording. */
    t: number;
    kind: 'page' | 'click' | 'input' | 'step' | 'error' | 'warning' | 'network';
    text: string;
    /** For a click: what changed on the page in the next 2 seconds. */
    after?: string[];
}
export declare function replaySteps(file: FlowFile): ReplayStep[];
/** Everything that happened, in order: page loads, clicks (with what changed after), typing, steps and problems. */
export declare function flowTimeline(file: FlowFile): ReplayMoment[];
/** The page as it was at `t` ms from the start. */
export declare function domAt(file: FlowFile, t: number): ReplayDom;
export interface InspectOptions {
    /** A step's number: the page when its element was picked. */
    step?: number;
    /** Or a time, in ms from the start. */
    at?: number;
    /** Only these elements (a simple selector), else the step's element, else the whole page. */
    selector?: string;
    /** Levels of parents to include around the element. Default 2. */
    around?: number;
    /** The longest HTML returned. Default 40,000 characters. */
    max?: number;
}
/**
 * What an agent reads about a flow. Without a step or time: the timeline. With one: the
 * moments just before it, and the page's HTML then, around the step's element or a selector.
 */
export declare function inspectFlow(file: FlowFile, opts?: InspectOptions): string;
export {};
