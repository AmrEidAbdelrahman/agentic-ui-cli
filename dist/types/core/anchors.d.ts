import type { GrepAnchors } from './types.js';
/** Visible text, whitespace collapsed, skipping ignored and sensitive subtrees. Max 120 chars. */
export declare function visibleText(el: Element, ignoreAttribute?: string): string;
export declare function buildAnchors(el: Element, ignoreAttribute?: string): GrepAnchors;
