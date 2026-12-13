import { type ReportSection, type TeamRules } from '../core/index.js';
export type AccessMode = 'open' | 'url-flag' | 'passcode';
/** copy: to the clipboard. The rest are downloads: PDF, spreadsheet, web page, Markdown, JSON. */
export type ExportFormat = 'copy' | 'pdf' | 'csv' | 'html' | 'md' | 'json';
export type UiSetting = 'theme' | 'position' | 'shortcut' | 'color';
export type ToolbarThemeName = 'dark' | 'light' | 'system';
export type ToolbarPositionName = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export interface AgenticUIConfig {
    /** Environments whose builds get the toolbar. Any other build has none of it. Default ['development']. */
    environments?: string[];
    /** Who sees the toolbar. Default: open in development, url-flag (`?feedback=on`) elsewhere. */
    access?: {
        mode?: AccessMode;
        /** URL parameter that turns it on (`?feedback=on`) and off (`?feedback=off`). Default "feedback". */
        param?: string;
        /** For mode "passcode". Only a hash of it reaches the page; set it from AGENTIC_UI_PASSCODE, not in a committed file. */
        passcode?: string;
    };
    /** Label on the bar. Default: the environment's name, except in development. false: none. */
    badge?: string | false;
    features?: {
        /** Notes on selected text. Default true. */
        textComments?: boolean;
        /** Notes on a dragged area. Default true. */
        areaNotes?: boolean;
        screenshots?: boolean | {
            max?: number;
        };
        replay?: boolean | {
            minutes?: number;
        };
        /**
         * The Flow button: notes added while it records are numbered steps, saved with the page's
         * problems as one more note. `replay` also records the page itself (its DOM, in the page:
         * no screen sharing, typed values masked) as a replay file. Default on, with the replay.
         */
        flow?: boolean | {
            replay?: boolean;
        };
        /** Errors and console warnings: counted on the bar, listed to make notes of, and added to notes and flows. Default true. */
        console?: boolean;
        /** Failed requests (status 400 and up, or no answer), the same way. Only method, address and status are kept. Default true. */
        network?: boolean;
        /** Source files and line numbers in notes. Default true. */
        sourceInfo?: boolean;
        /**
         * The tester's setup on every note: browser and OS, screen and window size, language and
         * time zone, dark mode and accessibility settings, connection, how far down the page they
         * were, and the site's pages they visited before (paths only). Default true.
         */
        deviceInfo?: boolean;
        /** How notes leave the browser. true: all formats. Default all. */
        export?: boolean | ExportFormat[];
        /**
         * Import in the Notes panel: opens a tester's JSON export (or its ZIP with screenshots), so
         * their notes from staging show as pins on your own copy of the app, ready to copy for your
         * coding agent. Default: on in development only.
         */
        import?: boolean;
        /** Improve: drafts the ticket fields with a model. */
        improve?: boolean;
        /** Claude Code and other coding agents, through the local bridge. Default: on in development only. */
        agent?: boolean;
    };
    /** Ticket fields on notes: expected, actual, steps, severity, type. false: notes are just comments. */
    fields?: false | {
        types?: string[];
        /** Most severe first. */
        severities?: Array<string | {
            name: string;
            definition?: string;
        }>;
        /** With {summary}, {component}, {page}, {severity} and {type}. */
        titleFormat?: string;
        /** Sections a note must have before it can be saved. */
        required?: ReportSection[];
        /** Ticket language. Empty: the language the tester writes in. */
        language?: string;
    };
    privacy?: {
        /** CSS selectors of elements that can't be noted, and whose text never goes in a note. */
        mask?: string[];
        /** URL parameters kept in a note's address. Others are dropped, since they often carry tokens. */
        keepUrlParams?: string[];
    };
    ui?: {
        theme?: ToolbarThemeName;
        position?: ToolbarPositionName;
        shortcut?: string;
        color?: string;
        /** Settings testers may change in the toolbar. Default all. */
        userCanChange?: UiSetting[];
    };
    build?: {
        /** Shown in notes. "env:NAME" reads a variable at build time, e.g. "env:GIT_SHA". */
        version?: string;
    };
}
export interface ResolvedFeatures {
    textComments: boolean;
    areaNotes: boolean;
    screenshots: {
        max: number;
    } | false;
    replay: {
        minutes: number;
    } | false;
    flow: {
        replay: boolean;
    } | false;
    console: boolean;
    network: boolean;
    sourceInfo: boolean;
    deviceInfo: boolean;
    export: ExportFormat[];
    import: boolean;
    improve: boolean;
    agent: boolean;
}
/** What the page gets. JSON only: the build plugin writes it into the bundle. */
export interface ResolvedConfig {
    version: 1;
    enabled: boolean;
    environment: string;
    access: {
        mode: AccessMode;
        param: string;
        passcodeHash?: string;
    };
    badge?: string;
    features: ResolvedFeatures;
    fields: TeamRules | null;
    privacy: {
        mask: string[];
        keepUrlParams: string[];
    };
    ui: {
        defaults: {
            theme?: ToolbarThemeName;
            position?: ToolbarPositionName;
            shortcut?: string;
            color?: string;
        };
        userCanChange: UiSetting[];
    };
    build: {
        version?: string;
    };
}
export interface ResolveInput {
    /** The declared config, e.g. the default export of agentic-ui.config.ts. */
    config?: AgenticUIConfig;
    /** Variables: AGENTIC_UI_* overrides, APP_ENV, and any named by "env:NAME". */
    env?: Record<string, string | undefined>;
    /** The environment when neither AGENTIC_UI_ENV nor APP_ENV says, e.g. Vite's mode. Default "development". */
    fallbackEnvironment?: string;
    /** SHA-256 as hex, for the passcode. The build plugin passes Node's; needed only with a passcode. */
    sha256?: (text: string) => string;
}
export interface Resolution {
    config: ResolvedConfig;
    /** Mistakes that should stop the build. */
    errors: string[];
    /** Things that work, but not as the config asks. */
    warnings: string[];
}
export declare const FEATURES: readonly ['textComments', 'areaNotes', 'screenshots', 'replay', 'flow', 'console', 'network', 'sourceInfo', 'deviceInfo', 'export', 'import', 'improve', 'agent'];
export declare const EXPORT_FORMATS: ExportFormat[];
export declare const UI_SETTINGS: UiSetting[];
/**
 * Features the npm package accepts but doesn't do yet. Turning one on warns, so nobody
 * expects it on staging. Each leaves this list when it's built.
 */
export declare const NOT_BUILT: ReadonlyArray<(typeof FEATURES)[number]>;
/** Typed helper for agentic-ui.config.ts. */
export declare function defineConfig(config: AgenticUIConfig): AgenticUIConfig;
/** What's hashed for a passcode. The page compares hashes, so it never holds the passcode. */
export declare function passcodeText(passcode: string): string;
/** SHA-256 of the passcode, in the page (Web Crypto). */
export declare function hashPasscode(passcode: string): Promise<string>;
/**
 * Turns the declared config and the environment's variables into what the page gets.
 * Order, last wins: defaults, the config, AGENTIC_UI_* variables. Never throws: it
 * collects every mistake in `errors`, so the build can list them all at once.
 */
export declare function resolveConfig(input?: ResolveInput): Resolution;
/** "alt+shift+a" → "Alt+Shift+KeyA", the form the toolbar stores; null if it isn't one. */
export declare function normalizeShortcut(input: string): string | null;
declare global {
    /**
     * Set by @agentic-ui/build-plugin: the resolved config (as JSON text on Next.js), or false
     * when this build has no toolbar. Pass it to start() as it is. `if (__AGENTIC_UI__) import('./agentic-ui.start')` keeps it out of other builds.
     */
    const __AGENTIC_UI__: ResolvedConfig | string | false;
}
