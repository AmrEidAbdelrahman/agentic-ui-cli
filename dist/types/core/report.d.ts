import type { Annotation, NoteReport } from './types.js';
export type ReportSection = 'expected' | 'actual' | 'steps' | 'severity';
export interface SeverityRule {
    /** The team's name, e.g. "Critical". */
    name: string;
    /** In the team's own words, e.g. "Blocks checkout or loses data." */
    definition: string;
    /** The value in each tracker, by connector name, e.g. { jira: 'Highest', 'azure-devops': '1 - Critical', linear: '1' }. */
    trackers?: Record<string, string>;
}
/** The team's rules for tickets. Shared in team presets. */
export interface TeamRules {
    /** Most severe first. */
    severities: SeverityRule[];
    types: string[];
    /**
     * The title, with {summary}, {component}, {page}, {severity} and {type} filled in.
     * Default "{summary}".
     */
    titleFormat?: string;
    /** Sections a note must have before it can be saved. */
    required?: ReportSection[];
    /** The ticket language, e.g. "English". Empty: the language the tester writes in. */
    language?: string;
    /** Every new note gets a draft; the tester still confirms it. */
    improveEvery?: boolean;
}
export declare const DEFAULT_RULES: TeamRules;
/** Rules read from storage or a preset file, with anything missing or malformed taken from the defaults. */
export declare function normalizeRules(v: unknown): TeamRules;
/** Required sections the report leaves empty, by label, e.g. ["Expected", "Actual"]. */
export declare function missingSections(report: NoteReport | undefined, rules: Pick<TeamRules, 'required'>): string[];
/** True when the report has nothing in it worth keeping. */
export declare function emptyReport(r: NoteReport | undefined): boolean;
/**
 * The report with the team's rules applied: the title format, the severity's tracker
 * values, and the severity spelled as the team spells it. Empty fields are dropped.
 */
export declare function applyRules(a: Annotation, report: NoteReport, rules: TeamRules, o?: {
    formatTitle?: boolean;
}): NoteReport;
/** "Minor · Visual", or ''. */
export declare function severityLabel(r: NoteReport | undefined): string;
/**
 * The report as plain "Label: value" lines, for issue descriptions and agents. Steps are
 * "- 1. …" lines under "Steps:", like the details list.
 */
export declare function reportLines(r: NoteReport | undefined): string[];
/** The first paragraph of a ticket: the report's summary (in the ticket language), else the tester's comment. */
export declare function noteLead(a: Annotation): string;
/** What the model answers: a draft, or one question when the note is ambiguous. */
export interface ImproveDraft {
    question?: string;
    /** Two to four short answers the tester can tap. */
    options?: string[];
    report?: NoteReport;
}
/** The JSON the model must answer with, as a JSON Schema (for providers with structured output). */
export declare const IMPROVE_SCHEMA: {
    readonly type: 'object';
    readonly additionalProperties: false;
    readonly required: readonly ['question', 'options', 'title', 'summary', 'expected', 'actual', 'steps', 'severity', 'severityReason', 'type'];
    readonly properties: {
        readonly question: {
            readonly type: 'string';
            readonly description: 'One clarifying question, only when the note is ambiguous; else empty.';
        };
        readonly options: {
            readonly type: 'array';
            readonly items: {
                readonly type: 'string';
            };
            readonly description: 'Two to four short answers to the question; empty when there is no question.';
        };
        readonly title: {
            readonly type: 'string';
        };
        readonly summary: {
            readonly type: 'string';
        };
        readonly expected: {
            readonly type: 'string';
        };
        readonly actual: {
            readonly type: 'string';
        };
        readonly steps: {
            readonly type: 'array';
            readonly items: {
                readonly type: 'string';
            };
        };
        readonly severity: {
            readonly type: 'string';
        };
        readonly severityReason: {
            readonly type: 'string';
        };
        readonly type: {
            readonly type: 'string';
        };
    };
};
export interface ImproveContext {
    rules: TeamRules;
    /** The comments of the earlier steps, when the note is a step of a recorded flow. */
    flowSteps?: string[];
    /** The tester's answer to the model's question. */
    clarified?: {
        question: string;
        answer: string;
    };
    /** Ask no question this time (the tester already answered one). */
    noQuestion?: boolean;
}
/** The system prompt: what to write, the team's severities, and the JSON to answer with. */
export declare function improveSystem(ctx: ImproveContext): string;
/** The user message: the note and its context, as text (the screenshot goes alongside, as an image). */
export declare function improveUser(a: Annotation, ctx: ImproveContext): string;
/** Reads the model's answer into a draft with the team's rules applied. Throws when it isn't usable. */
export declare function parseImprove(text: string, a: Annotation, ctx: ImproveContext, by: string): ImproveDraft;
