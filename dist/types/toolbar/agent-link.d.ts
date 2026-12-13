import type { Handler, SessionInfo } from '../core/index.js';
import type { McpHandler } from '../claude/index.js';
export interface AgentLinkState {
    /** How the toolbar reaches the bridge: the dev env file, a pairing, or not at all yet. */
    via: 'env' | 'paired' | null;
    /** Whether the bridge answered the last check; null before the first. */
    reachable: boolean | null;
    /** The project the bridge serves, e.g. "shop". */
    project?: string;
    /** Connected sessions, the first started first. */
    sessions: SessionInfo[];
    /** The session notes go to; null: any. */
    target: string | null;
}
export interface AgentLink {
    state(): AgentLinkState;
    /** Asks the bridge for its sessions again. */
    refresh(): Promise<void>;
    subscribe(fn: () => void): () => void;
    /** Pairs with the code from `/agentic-ui:pair`. Throws with a sentence for people. */
    pair(code: string): Promise<void>;
    /** Forgets the pairing made here (not the env file's connection). */
    unpair(): void;
    setTarget(id: string | null): void;
}
/**
 * The link, and the handler to give the toolbar (the env file's, else one from a pairing).
 * `changed` runs after a pairing or unpairing, so the host mounts the toolbar again with the new handler.
 */
export declare function agentLink(handlers: readonly Handler[], changed: () => void): Promise<{
    link: AgentLink;
    handler: () => McpHandler | null;
}>;
