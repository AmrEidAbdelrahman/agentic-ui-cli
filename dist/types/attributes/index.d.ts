import type { Adapter, SourceLocation } from '../core/index.js';
export interface AttributesAdapterOptions {
    /** Attribute naming the component an element belongs to. Default `data-component`. */
    componentAttribute?: string;
    /** Attribute holding `file:line` or `file:line:column`. Default `data-source`. */
    sourceAttribute?: string;
    /** Reported as `ComponentInfo.framework`. Default `'attributes'`. */
    framework?: string;
}
/** Parses `src/ui/Button.tsx:42` or `src/ui/Button.tsx:42:7`. A bare file name is allowed. */
export declare function parseSource(value: string): SourceLocation | undefined;
/**
 * Reads component info from DOM attributes, so it works with any framework:
 * hand-written attributes, or the ones the Phase 3 build plugin adds.
 */
export declare function attributes(options?: AttributesAdapterOptions): Adapter;
