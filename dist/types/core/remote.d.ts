import type { Adapter } from './types.js';
export type Side = 'main' | 'isolated';
type Handler = (payload: unknown) => unknown | Promise<unknown>;
/** A request/response channel over window messages, between the two worlds of one page. */
export declare class WindowChannel {
    private readonly nonce;
    private readonly side;
    private readonly win;
    private seq;
    private readonly waiting;
    private readonly handlers;
    private readonly listener;
    constructor(nonce: string, side: Side, win?: Window);
    handle(op: string, fn: Handler): void;
    request<T>(op: string, payload?: unknown, timeoutMs?: number): Promise<T>;
    close(): void;
    private post;
    private onMessage;
}
export declare const PROBE_ATTRIBUTE = "data-agentic-ui-probe";
/**
 * Runs in the main world: answers `resolve`, `route` and `prepare` for the real adapters.
 * The element is found by a probe attribute the isolated world set on it.
 */
export declare function serveAdapters(channel: WindowChannel, adapters: Adapter[], doc?: Document): void;
/**
 * Runs in the isolated world: one stand-in adapter per real adapter. `detect()`
 * returns true because the answer would need a round trip; `resolve()` returns
 * null when the real adapter didn't detect its framework. `route()` must be sync,
 * so it returns the route from the latest answer.
 */
export declare function remoteAdapters(channel: WindowChannel, names: string[], timeoutMs?: number): Adapter[];
export {};
