import { type FlowIssue } from './issue.js';
import type { Annotation } from './types.js';
/** Inline code longer than any backtick run inside it. */
export declare function mdCode(s: string): string;
/** Core's detail lines as a list, the label in bold and every value in code. */
export declare function mdDetails(md: string): string;
/** A fenced block longer than any backtick run inside it. */
export declare function mdFence(lang: string, text: string): string;
/** The notes in a Markdown description's fenced JSON blocks. */
export declare function notesFromMarkdown(body: string | null | undefined): Annotation[];
export interface MarkdownBodyOptions {
    /** The tracker's longest description, in characters. */
    max: number;
    /** Markdown for each note's screenshot (same order as the batch), e.g. `![screenshot](url)`. */
    shots?: Array<string | undefined>;
    /** A line after the notes, e.g. GitHub's "No screenshot" or a link to annotation.json. */
    note?: string;
    /** How the JSON is wrapped: a collapsed `<details>` block (GitHub, GitLab) or a heading (Linear, which shows HTML as text). */
    wrap: 'details' | 'heading';
    /** Said instead of the JSON when even the smallest form doesn't fit. */
    tooLarge: string;
}
/**
 * The images a Markdown description shows (its uploaded screenshots), in order, so a
 * rewritten description keeps them without uploading again. Images inside code are skipped.
 */
export declare function imagesIn(markdown: string | null | undefined): string[];
/** Comment, details and screenshot per note, then the annotation JSON, shrunk to fit `max`. */
export declare function markdownBody(batch: Annotation[], o: MarkdownBodyOptions): string;
/** A recorded flow's description in Markdown: the user's text, the video, steps, problems and what was recorded. */
export declare function flowMarkdown(f: FlowIssue, o: {
    max: number;
    video?: string;
    files?: string[];
}): string;
