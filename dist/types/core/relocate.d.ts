import type { ElementInfo } from './types.js';
/**
 * Finds the element an annotation points at after a reload or hot reload. A unique test id
 * is trusted first. The selector's element counts only when it agrees with the anchors: a
 * positional selector can match a different element once the page changes (a list
 * reordered, an item added), and a wrong pin is worse than a detached one. Then the
 * anchors alone (aria-label + role, text + tag), then the selector's element again when
 * only numbers in its text changed. Returns null when nothing fits: the pin is detached.
 */
export declare function relocate(info: ElementInfo, doc?: Document): Element | null;
