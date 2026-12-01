import type { FlowReplay } from './replay.js';
import type { Annotation, ElementInfo, FlowCounts, FlowEvent, Rect } from './types.js';
/** The longest title Jira and Azure DevOps accept. */
export declare const ISSUE_TITLE_MAX = 255;
export declare function truncate(s: string, n: number): string;
/** The element a note is mainly about. */
export declare function primaryElement(a: Annotation): ElementInfo | undefined;
/** `[UI] <component or element text>: <start of the comment>`, at most 255 characters. */
export declare function issueTitle(a: Annotation): string;
/** The title of an issue for several notes. */
export declare function batchTitle(batch: Annotation[]): string;
/** The settings' comma-separated labels (default `agentic-ui`), plus the environment. */
export declare function issueLabels(labels: string | undefined, env?: string): string[];
/** The annotation as attached and embedded: the screenshot image is left out (it is its own attachment). */
export declare function agentJson(a: Annotation, dropStyles?: boolean): Annotation;
/** A note as stored on its issue for the team's pins: no screenshot, styles or details. */
export declare function noteForIssue(a: Annotation): Annotation;
/** The notes in an "Agent context" JSON block, or none when it isn't ours. */
export declare function notesFromJson(text: string): Annotation[];
/**
 * Core's markdown for one annotation, minus the heading, ID and comment the issue already
 * shows, plus the environment. With `index`, the first line is the numbered heading.
 */
export declare function issueDetails(a: Annotation, index?: number): string;
/** "1. <start of the comment>", the heading of a note in a batch issue. */
export declare function batchHeading(a: Annotation, i: number): string;
export declare const AGENT_CONTEXT_TITLE = "Agent context (annotation.json)";
export declare const JSON_TOO_LARGE = "The annotation is too large for the description. The full JSON is in the annotation.json attachment.";
/** The JSON embedded in an issue for one note or a batch. */
export declare function batchJson(batch: Annotation[], dropStyles?: boolean): Annotation | Annotation[];
/** Bytes and type of a data: URL screenshot. */
export declare function decodeDataUrl(dataUrl: string): {
    bytes: Uint8Array;
    type: string;
    ext: string;
} | null;
/** The most screenshots a note keeps: the first, and New screenshot's. */
export declare const MAX_SCREENSHOTS = 5;
/** A note's screenshots, the first one first. */
export declare function screenshotsOf(a: Annotation): Array<{
    dataUrl: string;
    rect: Rect;
}>;
/** A screenshot attachment's name, as `noteFiles` gives them: screenshot.webp, screenshot-2.webp, screenshot-1-2.webp… */
export declare const SCREENSHOT_FILE: RegExp;
/**
 * The files attached for a note or batch: each screenshot, then annotation.json. One note's
 * are screenshot, screenshot-2…; in a batch, note 1's are screenshot-1, screenshot-1-2…
 */
export declare function noteFiles(batch: Annotation[]): Array<{
    name: string;
    blob: Blob;
}>;
/** A recorded flow to file as one issue: what the user wrote, and the video (or only a replay). */
export interface FlowIssue {
    title: string;
    description: string;
    /** None for a replay made from the last minutes kept in the browser: those have no video. */
    video?: Blob;
    fileName?: string;
    /** Where the recording started. */
    page: {
        url: string;
        title: string;
    };
    startedAt: string;
    durationMs?: number;
    size: {
        width: number;
        height: number;
    };
    /** The site's environment, e.g. staging; added as a label. */
    env?: string;
    /** Notes added while recording, in step order. Their screenshots are attached as step-N. */
    steps?: Annotation[];
    /** Problems on the page while recording. */
    events?: FlowEvent[];
    counts?: FlowCounts;
    /** Recorded with "Video + replay": the page's DOM events (in flow.json) and the player with them built in (flow-replay.html). */
    replay?: {
        events: FlowReplay['events'];
        version: string;
        html: Blob;
    };
}
/** The replay file attached next to the video: opens in any browser. */
export declare const FLOW_REPLAY_FILE = "flow-replay.html";
/** What filing a flow returns. */
export interface FlowFiled {
    /** e.g. SHOP-142, or 1234 for an Azure DevOps work item. */
    key: string;
    url: string;
    /** False when the video couldn't be attached; `message` says why. */
    attached: boolean;
    message: string;
}
export declare const clock: (ms: number) => string;
export declare const megabytes: (n: number) => string;
/** Problems listed in the description; the rest are in flow.json. */
export declare const FLOW_EVENTS_IN_DESCRIPTION = 40;
/** "3 errors, 1 warning", or '' when there were none. */
export declare function problemSummary(c: FlowCounts | undefined): string;
/** One step: when, what was picked, and the comment. */
export declare function flowStepLine(a: Annotation): string;
export declare function flowEventLine(e: FlowEvent): string;
/** A flow's description as sections, for a handler to render: the user's text, steps, problems, and what was recorded. */
export interface FlowSections {
    text: string;
    steps: string[];
    /** Null when there were no problems. */
    problems: {
        heading: string;
        lines: string[];
        more: string | null;
    } | null;
    facts: string[];
}
export declare function flowSections(f: FlowIssue): FlowSections;
/** A flow's title: what the user wrote, or where it was recorded. */
export declare function flowTitle(f: FlowIssue): string;
/** Everything about the flow for an agent or a script: the steps (without images) and every problem. */
export declare function flowJson(f: FlowIssue): unknown;
/** The steps' screenshots, flow.json and, with a replay, flow-replay.html: attached next to the video. */
export declare function flowFiles(f: FlowIssue): Array<{
    name: string;
    blob: Blob;
}>;
