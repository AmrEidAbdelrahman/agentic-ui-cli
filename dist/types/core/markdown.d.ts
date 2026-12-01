import type { Annotation } from './types.js';
export declare function annotationToMarkdown(a: Annotation, index: number): string;
/** The shared formatter every handler uses, so all destinations get the same text. */
export declare function toMarkdown(batch: Annotation[]): string;
