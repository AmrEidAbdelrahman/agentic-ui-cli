import type { Adapter } from '../core/index.js';
import { type ServerFrameResolver } from './resolver.js';
export type { ServerFrameResolver, Location } from './resolver.js';
export type { StackFrame } from './stack.js';
export { isServerFrame, serverFrameFile, parseStack } from './stack.js';
export { toProjectPath, isLibraryPath } from './paths.js';
export interface ReactAdapterOptions {
    /** Absolute project root, so absolute source paths become relative. The bridge supplies it. */
    projectRoot?: string;
    /** Maps Server Component frames. The bridge supplies it; without it, Server Components have names only. */
    resolveServerFrames?: ServerFrameResolver;
    /**
     * How long to wait for source maps before returning names without locations.
     * Kept under core's 500 ms adapter timeout so a slow map never loses the hierarchy.
     */
    sourceTimeoutMs?: number;
    /** Keep at most this many hierarchy entries, innermost first. */
    maxHierarchy?: number;
}
export declare function react(options?: ReactAdapterOptions): Adapter;
