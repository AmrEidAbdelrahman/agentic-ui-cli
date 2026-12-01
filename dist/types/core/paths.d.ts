export interface PathOptions {
    /** Absolute project root; paths under it become relative. */
    projectRoot?: string;
    /** The page origin; same-origin URLs become root-relative paths (Vite). */
    origin?: string;
}
export declare function toProjectPath(source: string, opts?: PathOptions): string;
/** Code that isn't the app's own: dependencies and bundler runtimes. */
export declare function isLibraryPath(path: string): boolean;
