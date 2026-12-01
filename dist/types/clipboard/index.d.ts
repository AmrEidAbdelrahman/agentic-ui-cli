import type { Annotation, Handler, HandlerContext } from '../core/index.js';
export declare const DEFAULT_PREAMBLE: string;
export interface ClipboardOptions {
    /** Button text in the toolbar. Default "Copy". */
    label?: string;
    /** A line placed before the notes, for pasting into an agent. `false` leaves it out. */
    preamble?: string | false;
    /** Also append the raw annotations as a fenced JSON block. Default false. */
    includeJson?: boolean;
}
/** The exact text the handler copies. Exported so other tools can produce the same output. */
export declare function formatForClipboard(batch: Annotation[], ctx: HandlerContext, options?: ClipboardOptions): string;
/** Copies the batch as agent-ready markdown, to paste into any coding agent. */
export declare function clipboard(options?: ClipboardOptions): Handler;
