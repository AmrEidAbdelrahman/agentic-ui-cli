export interface DebugSource {
    fileName: string;
    lineNumber: number;
    columnNumber?: number;
}
export interface Fiber {
    tag: number;
    type: unknown;
    elementType: unknown;
    return: Fiber | null;
    _debugSource?: DebugSource | null;
    _debugStack?: {
        stack?: string;
    } | null;
    _debugInfo?: unknown[] | null;
}
export interface ServerComponentInfo {
    name: string;
    env: string;
    stack?: string;
}
export declare const COMPONENT_TAGS: Set<number>;
/** The fiber for an element, or for its nearest ancestor that has one. */
export declare function fiberFor(el: Element): Fiber | null;
export declare function hasReact(doc: Document): boolean;
export declare function componentName(type: unknown): string | null;
export declare function stackOf(value: unknown): string | undefined;
/** Server Components listed on a fiber, outermost first. */
export declare function serverComponents(f: Fiber): ServerComponentInfo[];
