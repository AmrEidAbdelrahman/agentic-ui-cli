import { type SourceMap } from './sourcemap.js';
import { type StackFrame } from './stack.js';
import { type PathOptions } from './paths.js';
export interface Location {
    file: string;
    line: number;
    column?: number;
}
/** Maps Server Component frames, which point at files only the dev server's machine can read. */
export type ServerFrameResolver = (frames: StackFrame[]) => Promise<Array<Location | null>>;
/** 'library' when every frame is dependency code; null when nothing could be resolved. */
export type FrameResult = Location | 'library' | null;
type Fetch = (url: string) => Promise<{
    ok: boolean;
    text(): Promise<string>;
}>;
/** Loads and caches the source map for each script URL. */
export declare class ScriptMaps {
    private readonly fetchText;
    private readonly cache;
    constructor(fetchText: Fetch);
    get(scriptUrl: string): Promise<SourceMap | null>;
    has(scriptUrl: string): boolean;
    private load;
}
export declare class StackResolver {
    private readonly maps;
    private readonly paths;
    private readonly resolveServerFrames?;
    private readonly cache;
    constructor(maps: ScriptMaps, paths: PathOptions, resolveServerFrames?: ServerFrameResolver | undefined);
    /** The first frame of an element-creation stack that maps to app code. */
    firstAppFrame(stack: string): Promise<FrameResult>;
    private resolve;
}
export {};
