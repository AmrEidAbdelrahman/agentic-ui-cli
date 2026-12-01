import type { Annotation } from '../core/index.js';
export type ToolbarPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export type ToolbarTheme = 'dark' | 'light' | 'system';
export interface Settings {
    shortcut: string;
    position: ToolbarPosition;
    /** Handler names the developer switched off. Stored as "off" so new handlers start on. */
    disabledHandlers: string[];
    /** Toolbar colour scheme. "system" follows prefers-color-scheme. */
    theme: ToolbarTheme;
    /** Colour of pins, highlights and screenshot outlines, from ANNOTATION_COLORS. '' is the theme's purple. */
    color: string;
}
/** The colours annotations can take. Each keeps white pin numbers readable. */
export declare const ANNOTATION_COLORS: Array<{
    name: string;
    value: string;
}>;
/** The purple used when no colour is chosen, for places outside the toolbar (screenshots). */
export declare const DEFAULT_ANNOTATION_COLOR = "#6457f9";
export declare const DEFAULT_SETTINGS: Settings;
/**
 * Where the toolbar keeps annotations and settings. The npm package uses
 * localStorage (sync); the Chrome extension uses chrome.storage (async).
 */
export interface ToolbarStorage {
    get(key: string): unknown | Promise<unknown>;
    set(key: string, value: unknown): void | Promise<void>;
    /** Reports changes made elsewhere (another tab, the extension's side panel). */
    watch?(key: string, cb: (value: unknown) => void): () => void;
}
export declare const localStorageBackend: ToolbarStorage;
/** Annotations for one project, persisted in the browser. */
export declare class AnnotationStore {
    private readonly key;
    private readonly storage;
    private items;
    private readonly listeners;
    /** Resolves once stored annotations are loaded (immediately for localStorage). */
    readonly ready: Promise<void>;
    private readonly unwatch;
    constructor(key: string, storage?: ToolbarStorage);
    dispose(): void;
    all(): readonly Annotation[];
    get(id: string): Annotation | undefined;
    add(a: Annotation): void;
    update(id: string, patch: Partial<Annotation>): void;
    remove(ids: string[]): void;
    subscribe(fn: () => void): () => void;
    private commit;
    private notify;
}
/** Saved choices win over team defaults from init(), which win over built-in defaults. */
export declare function loadSettings(key: string, defaults?: Partial<Settings>, saved?: unknown): Settings;
export declare function saveSettings(key: string, settings: Settings, storage?: ToolbarStorage): void;
/** Settings from any storage: sync when it is sync, so the toolbar renders once with them. */
export declare function readSettings(key: string, defaults: Partial<Settings>, storage: ToolbarStorage): Settings | Promise<Settings>;
