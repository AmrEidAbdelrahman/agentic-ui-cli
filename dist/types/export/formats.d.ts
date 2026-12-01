import { type Annotation } from '../core/index.js';
export interface ExportSite {
    origin: string;
    env?: string;
    notes: Annotation[];
}
export type ExportFormat = 'pdf' | 'csv' | 'html' | 'md' | 'json';
/** One comment, flattened for any format. */
export interface Row {
    n: number;
    site: string;
    env: string;
    url: string;
    pageTitle: string;
    element: string;
    component: string;
    source: string;
    comment: string;
    status: string;
    sentTo: string;
    links: string[];
    /** Connector details ("Assignee: Ada") and the note's chosen details ("Browser: Chrome 142 on macOS 15"). */
    details: string[];
    created: string;
    /** Path inside the zip, when the note has a screenshot. */
    shotFile?: string;
    shot?: {
        bytes: Uint8Array;
        dataUrl: string;
        ext: string;
    };
}
/** What the comment is on, in words: a component, an element and its text, or an area. */
export declare function describeTarget(a: Annotation): string;
export declare function decodeDataUrl(dataUrl: string): {
    bytes: Uint8Array;
    ext: string;
} | null;
export interface RowOptions {
    /** Extra lines for a note, e.g. a tracker's "Assignee: Ada". The extension adds its connectors'. */
    describe?: (a: Annotation) => string[];
}
export declare function rows(sites: ExportSite[], opts?: RowOptions): Row[];
/** A cell, quoted as needed. Cells a spreadsheet would run as a formula start with a quote instead. */
export declare function csvCell(v: string): string;
export declare function toCsv(list: Row[]): string;
export declare function toMarkdown(list: Row[], when: Date): string;
export declare function toJson(sites: ExportSite[], list: Row[], when: Date): string;
export declare function toHtml(list: Row[], when: Date): string;
export interface ExportFile {
    name: string;
    type: string;
    data: Uint8Array | string;
}
export declare function fileName(sites: ExportSite[], ext: string, when: Date): string;
/**
 * Builds a text format. Markdown and JSON reference their screenshots, so with any they
 * come as a .zip with a screenshots/ folder; the spreadsheet names its screenshot files too.
 */
export declare function buildTextExport(format: Exclude<ExportFormat, 'pdf'>, sites: ExportSite[], when?: Date, opts?: RowOptions): ExportFile;
