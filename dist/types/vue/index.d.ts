import { type Adapter } from '../core/index.js';
export interface VueAdapterOptions {
    /** Absolute project root, so absolute `__file` paths become relative. */
    projectRoot?: string;
    /** Keep at most this many hierarchy entries, innermost first. */
    maxHierarchy?: number;
}
/** `src/ui/Card.vue` → `Card`; `src/ui/Card/index.vue` → `Card`. */
export declare function nameFromFile(file: string): string | undefined;
export declare function hasVue(doc: Document): boolean;
/**
 * Reads component names and files from Vue 3 (and Vue 2) development builds.
 * `source` is the file of the component the element sits in; `callSite` is the
 * file of the component that rendered it. Vue keeps no line numbers at runtime.
 */
export declare function vue(options?: VueAdapterOptions): Adapter;
