export interface Journey {
    /** The paths before the current page, oldest first, up to `max`. */
    before(max?: number): string[];
    dispose(): void;
}
/** Starts noting the pages visited. Calling it again returns the one already running. */
export declare function watchJourney(): Journey;
