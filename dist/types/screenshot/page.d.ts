import type { Annotation } from '../core/index.js';
import { type CaptureRequest } from './annotate.js';
import { type CaptureContext } from './request.js';
/** The viewport as it is now, drawn from the DOM. */
export declare function drawViewport(opts?: {
    scale?: number;
    timeoutMs?: number;
}): Promise<HTMLCanvasElement>;
/** Draws the viewport and the note's outline, callout and masks onto it. */
export declare function screenshotFromPage(req: CaptureRequest): Promise<NonNullable<Annotation['screenshot']>>;
/**
 * A note's screenshot, all in the page: measures the outline (scrolling it into view), hides
 * the toolbar, draws, and shows it again.
 */
export declare function noteScreenshot(a: Annotation, ctx: CaptureContext & {
    hideUi?(): Promise<() => void>;
}, opts?: {
    mask?: string;
}): Promise<NonNullable<Annotation['screenshot']>>;
