import { type InitOptions, type ToolbarController } from './toolbar.js';
export type { InitOptions, ToolbarController, EnrichContext, FlowHost, FlowSend, FlowSent, FlowRecording, FlowRun, ProblemsHost, NoteField, NoteFieldValues, ImproveHost, ImproveSettings } from './toolbar.js';
export { MARKER_ATTRIBUTE, MARKER_VERSION, agentWho, formatBytes, formatClock, linkLabel, problemComment, unfileWords, type UnfilePart } from './toolbar.js';
export type { Settings, ToolbarPosition, ToolbarStorage } from './store.js';
export { ANNOTATION_COLORS, DEFAULT_ANNOTATION_COLOR, localStorageBackend } from './store.js';
export { DEFAULT_SHORTCUT, formatShortcut } from './shortcut.js';
export { watchProblems, problemCounts, flowEvents, type PageProblem, type ProblemLog } from './problems.js';
export { pageFlow, type PageFlowOptions } from './page-flow.js';
export { watchJourney, type Journey } from './journey.js';
export { start, toolbarOptions, allowed, type Started } from './start.js';
export { defineConfig, resolveConfig, type AgenticUIConfig, type ResolvedConfig, type Resolution } from './config.js';
/**
 * Mounts the toolbar. Calling it again (for example when hot reload re-runs
 * the dev-only import) replaces the previous instance instead of adding a second.
 */
export declare function init(options?: InitOptions): ToolbarController;
