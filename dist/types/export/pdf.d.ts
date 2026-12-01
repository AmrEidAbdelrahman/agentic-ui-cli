import type { Row } from './formats.js';
/** A4 in PDF points (1/72 inch). */
export declare const PAGE: {
    width: number;
    height: number;
};
export interface PdfPage {
    jpeg: Uint8Array;
    width: number;
    height: number;
}
/** A PDF with one full-page JPEG image per page. */
export declare function buildPdf(pages: PdfPage[]): Uint8Array;
export interface PdfProgress {
    (page: number): void;
}
/** Draws the report and returns the PDF bytes. Needs a DOM (canvas): the export page. */
export declare function renderPdf(list: Row[], when: Date, onPage?: PdfProgress): Promise<Uint8Array>;
