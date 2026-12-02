export interface ReplayMarker {
    /** Ms from the start of the recording. */
    t: number;
    kind: 'step' | 'error' | 'warning' | 'network';
    label: string;
}
export interface ReplayData {
    events: Array<{
        type: number;
        timestamp: number;
        data: unknown;
    }>;
    /** When the recording started, ms since the epoch: markers count from here. */
    startedAt: number;
    markers: ReplayMarker[];
}
