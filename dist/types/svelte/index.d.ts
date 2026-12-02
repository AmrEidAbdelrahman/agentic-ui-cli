import { type Adapter } from '../core/index.js';
export interface SvelteAdapterOptions {
    /** Absolute project root, so absolute paths become relative. */
    projectRoot?: string;
    /** Keep at most this many hierarchy entries, innermost first. */
    maxHierarchy?: number;
}
/** `src/ui/Card.svelte` → `Card`; `src/routes/+page.svelte` → `+page`; `src/ui/Card/index.svelte` → `Card`. */
export declare function nameFromFile(file: string): string | undefined;
export declare function hasSvelte(doc: Document): boolean;
/**
 * Reads component names and source locations from Svelte 5 (and Svelte 4) development builds.
 * `source` is where the element is written; `callSite` is where its component's tag is written.
 */
export declare function svelte(options?: SvelteAdapterOptions): Adapter;
