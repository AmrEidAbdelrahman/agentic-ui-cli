export declare const MAX_WIDTH = 1600;
export declare const QUALITY = 0.8;
type Rect = {
    x: number;
    y: number;
    width: number;
    height: number;
};
/** What to draw on a capture of the viewport. Rectangles are in CSS pixels of the viewport. */
export interface CaptureRequest {
    /** Outline around the selected element or area. */
    outline: Rect | null;
    /**
     * One outline per element for a note on several elements, numbered as in the ticket; `outline` is
     * then the box around them all, for the callout and the crop.
     */
    outlines?: Array<Rect & {
        n: number;
    }>;
    /** Form fields and private elements to paint over. */
    masks: Rect[];
    viewport: {
        width: number;
        height: number;
    };
    /** The comment, drawn in a callout next to the selection. */
    label?: string;
    /** The outline and callout colour, #rrggbb. */
    color?: string;
}
/**
 * Masks form fields, highlights the selection with the comment, scales to at most 1600 px wide and
 * encodes as WebP. Returns the outline rect in image pixels, for cropping.
 */
export declare function processCapture(pngDataUrl: string, req: CaptureRequest): Promise<{
    dataUrl: string;
    rect: Rect;
}>;
/** The same, from an image already decoded, e.g. a canvas drawn from the page. Closes the bitmap. */
export declare function processImage(bitmap: ImageBitmap, req: CaptureRequest): Promise<{
    dataUrl: string;
    rect: Rect;
}>;
export {};
