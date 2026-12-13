import type { Annotation } from '../core/index.js';
import { type ExportFile, type ExportFormat, type ExportSite, type RowOptions } from './formats.js';
import { type PdfAttachment, type PdfProgress } from './pdf.js';
export { buildTextExport, csvCell, decodeDataUrl, describeTarget, fileName, rows, toCsv, toHtml, toJson, toMarkdown, type ExportFile, type ExportFormat, type ExportSite, type Row, type RowOptions, } from './formats.js';
export { buildPdf, renderPdf, PAGE, PDF_NOTES_KEY, type PdfAttachment, type PdfPage, type PdfProgress } from './pdf.js';
export { concat, crc32, zip, type ZipEntry } from './zip.js';
export { readExport, unzip, type ImportedNotes, type ImportedFrom } from './read.js';
/** What each format is called on a button, in the order they're offered. */
export declare const FORMAT_LABELS: Record<ExportFormat, string>;
/** Any format as one file. Markdown, JSON and the spreadsheet come as a .zip when notes have screenshots. */
export declare function buildExport(format: ExportFormat, sites: ExportSite[], opts?: RowOptions & {
    when?: Date;
    onPage?: PdfProgress;
}): Promise<ExportFile>;
/** The notes inside a PDF: the JSON download (its .zip with screenshots), so the PDF can be imported too. */
export declare function notesAttachment(sites: ExportSite[], when: Date, opts?: RowOptions): PdfAttachment;
/** Saves a file from the page, as a download. */
export declare function download(file: ExportFile): void;
/** The notes of one site, for the toolbar on that site. */
export declare function siteOf(notes: readonly Annotation[], origin: string, env?: string): ExportSite[];
