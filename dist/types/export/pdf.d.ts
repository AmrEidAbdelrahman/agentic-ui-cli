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
/** A file inside the PDF (its viewer lists it under attachments): the notes, so the PDF can be imported. */
export interface PdfAttachment {
    name: string;
    type: string;
    data: Uint8Array | string;
}
/** The key that marks the notes attachment, for readExport. Other PDF readers ignore unknown keys. */
export declare const PDF_NOTES_KEY = "/AgenticUINotes";
/** A PDF with one full-page JPEG image per page, and the notes as an attachment when given. */
export declare function buildPdf(pages: PdfPage[], attachment?: PdfAttachment): Uint8Array;
export interface PdfProgress {
    (page: number): void;
}
/** Draws the report and returns the PDF bytes. Needs a DOM (canvas): the export page. */
export declare function renderPdf(list: Row[], when: Date, onPage?: PdfProgress, attachment?: PdfAttachment): Promise<Uint8Array>;
