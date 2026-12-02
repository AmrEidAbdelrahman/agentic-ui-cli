import type { Annotation, FlowEvent } from '../core/index.js';
import type { ReplayData, ReplayMarker } from './types.js';
export type { ReplayData, ReplayMarker } from './types.js';
/** rrweb's version, for flow.json: the events' format follows it. */
export declare const RRWEB_VERSION = "2.2.0";
/** The steps and problems as the player's markers. */
export declare function replayMarkers(steps: Annotation[], events: FlowEvent[]): ReplayMarker[];
export interface ReplayMeta {
    /** ms since the epoch. */
    startedAt: number | string;
    durationMs?: number;
    page: {
        url: string;
        title: string;
    };
}
/** flow-replay.html: the player, the events and the markers in one file. `playerJs` is replay-player.js. */
export declare function replayPage(flow: ReplayMeta, title: string, data: ReplayData, playerJs: string): Blob;
