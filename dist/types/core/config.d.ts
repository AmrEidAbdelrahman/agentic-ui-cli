import type { Annotation, AnnotationResult, ConfigSchema, Handler } from './types.js';
export type ConfigValidation = {
    ok: true;
    value: Record<string, unknown>;
} | {
    ok: false;
    errors: Record<string, string>;
};
/**
 * Checks settings against a handler's schema and fills defaults. The npm package
 * runs it on `init()` options; the extension runs it on the settings form.
 */
export declare function validateConfig(schema: ConfigSchema, input: Record<string, unknown>): ConfigValidation;
/** Splits settings into what may be synced or exported, and secrets (fields marked `writeOnly`). */
export declare function splitSecrets(schema: ConfigSchema, config: Record<string, unknown>): {
    plain: Record<string, unknown>;
    secrets: Record<string, unknown>;
};
/** Links an annotation was filed under, by handler name. */
export declare function filedLinks(a: Annotation): Record<string, string>;
/** Handlers that filed the annotation without a link (`AnnotationResult.filed`), e.g. a Slack webhook. */
export declare function filedUnlinked(a: Annotation): string[];
/**
 * The notes, of those being deleted, whose record at `handlerName` (a Jira issue) can go with
 * them: not a flow's steps, which are filed in the flow's issue, and not a record shared with
 * notes that stay (one issue per batch).
 */
export declare function filedToDelete(deleting: readonly Annotation[], all: readonly Annotation[], handlerName: string): Annotation[];
/**
 * Without a handler: a draft not sent to a two-way handler, and not filed anywhere (a Jira
 * issue, or a Slack webhook post with no link). Clipboard copies stay drafts, as in Phase 1.
 *
 * With a handler: whether the note still needs sending there. A handler that files notes
 * (`files`) or is two-way takes every note it hasn't had yet, even one filed elsewhere,
 * so one note can go to several destinations. Other handlers (the clipboard) take drafts.
 * A flow's steps never go to a handler that files notes: they're filed with their flow.
 */
export declare function isUnsent(a: Annotation, handler?: Pick<Handler, 'name' | 'twoWay' | 'files'>): boolean;
/** The annotation after one successful handler result. Returns it unchanged for a failed result. */
export declare function applyResult(a: Annotation, handler: {
    name: string;
    twoWay: boolean;
}, r: Pick<AnnotationResult, 'ok' | 'link' | 'extensions' | 'filed'>): Annotation;
