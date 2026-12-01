export declare function cssEscape(value: string): string;
export declare function attrValue(value: string): string;
/**
 * Builds the shortest stable selector for `el` within its document or shadow root.
 * Prefers data-testid, id and aria-label; falls back to a path anchored at the
 * nearest ancestor that has a unique stable attribute.
 */
export declare function buildSelector(el: Element): string;
