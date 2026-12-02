import type { ReplayData, ReplayMarker } from './types.js';
export type { ReplayData, ReplayMarker };
/** Plays the replay in `target`, sized to its width. Returns a function that removes it. */
export declare function mount(target: HTMLElement, data: ReplayData): () => void;
