import type { Annotation } from '../core/index.js';
import type { CaptureRequest } from './annotate.js';
type Box = {
    x: number;
    y: number;
    width: number;
    height: number;
    n?: number;
};
/** What the toolbar knows about the note being saved (its EnrichContext). */
export interface CaptureContext {
    /** The first element, for the outline and scrolling. */
    anchor: Element | null;
    /** The outline's colour, #rrggbb. */
    color?: string;
    /** The selected words or dragged area, in viewport pixels, when it isn't the element. */
    region?(): Box | null;
    /** One box per element for a note on several. */
    regions?(): Array<Box & {
        n: number;
    }>;
}
/** Every visible form field in the viewport, and anything matching `extra` (the team's privacy mask). */
export declare function maskRects(doc?: Document, extra?: string): CaptureRequest['masks'];
/**
 * The outline (the selected words for a text note, the dragged area, else the element; one per
 * element for a note on several) and the masks. Scrolls the selection into view when needed.
 */
export declare function captureRequest(a: Annotation, ctx: CaptureContext, opts?: {
    mask?: string;
}): Promise<CaptureRequest>;
export {};
