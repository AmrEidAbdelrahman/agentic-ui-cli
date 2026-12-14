import type { Annotation, Handler, SessionInfo, StatusUpdate } from '../core/index.js';
/** The contents of `.agentic-ui/local.json`, imported by the dev-only setup code. */
export interface BridgeConfig {
    port: number;
    token: string;
    host?: string;
}
export interface McpHandlerOptions {
    /** Toolbar button text. Default "Send to Claude Code". */
    label?: string;
    /**
     * Where live status comes from. Default: an EventSource to the bridge with the token.
     * The extension passes a function returning a short-lived stream URL, because its
     * service worker can't hold an EventSource and the long-lived token must stay out of the page.
     */
    events?: false | (() => Promise<string>);
}
/** Request bodies stay under the bridge's 5 MB cap; screenshots make annotations large. */
export declare const MAX_REQUEST_BYTES = 4500000;
/** Splits a batch into chunks whose JSON stays under `maxBytes`. A single oversized annotation goes alone. */
export declare function chunkBySize(batch: Annotation[], maxBytes?: number): Annotation[][];
/**
 * Live status updates from the bridge over one shared EventSource. EventSource
 * replays missed events itself (Last-Event-ID); on errors it closes and retries
 * with backoff, asking for a fresh URL each time, so a stopped bridge doesn't
 * flood the console and an expired stream token is replaced.
 */
export declare function statusStream(getUrl: () => string | Promise<string>): {
    subscribe(cb: (u: StatusUpdate) => void): () => void;
};
/**
 * One kind of the bridge's server-sent events ('status' for pins, 'feed' for the
 * side panel's Claude Code tab), with the reconnecting behavior described above.
 * `onOpen` runs on every (re)connection, so a caller can reload what it may have missed.
 */
export declare function eventStream<T>(getUrl: () => string | Promise<string>, event: string, onOpen?: () => void): {
    subscribe(cb: (data: T) => void): () => void;
};
/** Same shapes as adapter-react's StackFrame and Location, without depending on it. */
export interface ServerFrame {
    url: string;
    line: number;
    column: number;
    fn?: string;
}
export interface ResolvedFrame {
    file: string;
    line: number;
    column?: number;
}
export interface McpHandler extends Handler {
    /** Pass to `react({ resolveServerFrames })` so Server Components get source locations. */
    resolveServerFrames(frames: ServerFrame[]): Promise<Array<ResolvedFrame | null>>;
    /** The project and its agent sessions, live ones first. Throws when the bridge isn't running. */
    sessions(): Promise<{
        project: string;
        sessions: SessionInfo[];
    }>;
    /**
     * Notes sent from now on go to this session alone (null: to whichever session takes them first).
     * `strict`: never to another session; sending fails while it isn't connected.
     */
    setSession(id: string | null, strict?: boolean): void;
    /** The coding agent the notes go to, e.g. "Codex": names the button and the messages. */
    setAgent(name: string): void;
}
/**
 * Sends annotations to the local bridge, where Claude Code picks them up over
 * MCP, and reports Claude's replies and resolved status back to the pins.
 */
export declare function mcp(config: BridgeConfig, options?: McpHandlerOptions): McpHandler;
/**
 * Builds the handler from the `<port>:<token>` value that `agentic-ui init` writes
 * to `.env.development.local` (VITE_AGENTIC_UI_BRIDGE or NEXT_PUBLIC_AGENTIC_UI_BRIDGE).
 * Returns null when the variable is missing or malformed, so the toolbar still works without the bridge.
 */
export declare function mcpFromEnv(value: string | undefined, options?: McpHandlerOptions): McpHandler | null;
/**
 * Pairs a dev page on localhost with a project's bridge, using the code that `/agentic-ui-pair` in
 * Claude Code (or `agentic-ui-bridge pair`) shows: "<port>-<6 digits>". Returns what `mcp()` needs.
 */
export declare function pairBridge(code: string): Promise<BridgeConfig & {
    project: string;
    session?: SessionInfo;
}>;
