import type { Annotation, FlowCounts, FlowEvent } from './types.js';
export interface FlowNoteInput {
    /** The recording's ID. */
    id: string;
    title: string;
    description: string;
    /** Where the recording started. */
    page: {
        url: string;
        title: string;
    };
    startedAt: string;
    durationMs?: number;
    /** Video size in pixels. */
    size: {
        width: number;
        height: number;
    };
    env?: string;
    /** Notes added while recording, in step order. */
    steps?: Annotation[];
    events?: FlowEvent[];
    counts?: FlowCounts;
    /** Where the video was saved, relative to the project, when it was. */
    video?: string;
    /** Recorded with "Video + replay": where flow.json with the DOM events was saved, relative to the project. */
    replay?: string;
}
/** What `extensions.flow` holds on a flow's annotation. */
export interface FlowNoteData {
    recording: string;
    startedAt: string;
    durationMs?: number;
    size: {
        width: number;
        height: number;
    };
    env?: string;
    video?: string;
    /** flow.json with the replay's DOM events, relative to the project: read it with the inspect_flow tool. */
    replay?: string;
    /** The steps' annotation IDs, in order. */
    steps: string[];
    counts?: FlowCounts;
    events: FlowEvent[];
}
/** The ID of a flow's annotation: one per recording, so sending again doesn't add a second. */
export declare const flowNoteId: (recording: string) => string;
/** The recorded flow this annotation is, or undefined for an ordinary note. */
export declare function flowNoteData(a: Annotation): FlowNoteData | undefined;
/** The annotation an agent gets for a recorded flow. Its target is the whole viewport, with no elements. */
export declare function flowNote(f: FlowNoteInput): Annotation;
