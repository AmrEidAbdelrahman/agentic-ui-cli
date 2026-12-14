import type { Handler, SessionInfo } from '../core/index.js';
import type { McpHandler } from '../claude/index.js';
export interface AgentLinkState {
    /** How the toolbar reaches the bridge: a pairing, the dev env file, or not at all yet. */
    via: 'paired' | 'env' | null;
    /** Whether the bridge answered the last check; null before the first. */
    reachable: boolean | null;
    /** The project the bridge serves, e.g. "shop". */
    project?: string;
    /** The session this page paired with, while it's connected. */
    session: SessionInfo | null;
    /** Paired with a session that has ended since: nothing is sent until the developer pairs again. */
    sessionEnded: boolean;
    /** Without a paired session: how many sessions are open (notes go to the first that takes them). */
    open: number;
    /** The coding agent notes go to, e.g. "Claude Code" or "Codex", once known. */
    agent?: string;
}
export interface AgentLink {
    state(): AgentLinkState;
    /** Asks the bridge about the session again. */
    refresh(): Promise<void>;
    subscribe(fn: () => void): () => void;
    /** Pairs with the code the agent shows (`/agentic-ui-pair`, or "pair the toolbar"). Throws with a sentence for people. */
    pair(code: string): Promise<void>;
    /** Forgets the pairing made here (not the env file's connection). */
    unpair(): void;
}
/**
 * The link, and the handler to give the toolbar (the pairing's, else the env file's).
 * `changed` runs after a pairing or unpairing, so the host mounts the toolbar again with that handler.
 */
export declare function agentLink(handlers: readonly Handler[], changed: () => void): Promise<{
    link: AgentLink;
    handler: () => McpHandler | null;
}>;
