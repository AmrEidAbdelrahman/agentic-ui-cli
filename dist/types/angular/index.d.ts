import { type Adapter } from '../core/index.js';
interface DebugInfo {
    className?: string;
    filePath?: string;
    lineNumber?: number;
}
interface ComponentType {
    name?: string;
    ɵcmp?: {
        debugInfo?: DebugInfo | null;
    };
}
export interface AngularAdapterOptions {
    /** Absolute project root, so absolute paths become relative. */
    projectRoot?: string;
    /** Keep at most this many hierarchy entries, innermost first. */
    maxHierarchy?: number;
}
/** esbuild renames decorated classes to `_Foo` to hoist them; the name in the source is `Foo`. */
export declare function className(type: ComponentType): string | undefined;
export declare function hasAngular(doc: Document): boolean;
/**
 * Reads component names, and with the Angular CLI's dev builds their files and lines,
 * from Angular's development-mode debug API. The hierarchy follows the DOM, so content
 * projected into a component lists that component.
 */
export declare function angular(options?: AngularAdapterOptions): Adapter;
export {};
