import { type Annotation } from '../core/index.js';
export interface ImportedNotes {
    notes: Annotation[];
    /** The sites the notes were made on, e.g. ["https://staging.shop.com"]. */
    origins: string[];
    /** From the export's header, when it has one. */
    exportedAt?: string;
}
/** What the import adds to each note's `extensions`. */
export interface ImportedFrom {
    /** The file it came from. */
    file: string;
    /** When it was imported (ISO). */
    at: string;
    /** The environment the site was, e.g. "Staging". */
    env?: string;
}
/** The entries of a ZIP file: stored ones (what zip() writes) and deflated ones (a zip made again by hand). */
export declare function unzip(bytes: Uint8Array): Promise<Map<string, Uint8Array>>;
/**
 * The notes in an export file. Throws with a sentence for people when the file isn't one.
 * `name` is the file's name, kept on each note as where it came from.
 */
export declare function readExport(data: Uint8Array | string, name?: string, now?: Date): Promise<ImportedNotes>;
