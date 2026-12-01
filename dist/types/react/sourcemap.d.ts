export interface RawSourceMap {
    version: number;
    sources?: Array<string | null>;
    sourceRoot?: string;
    mappings?: string;
    sections?: Array<{
        offset: {
            line: number;
            column: number;
        };
        map?: RawSourceMap;
    }>;
}
/** 1-based line and column, like stack traces. `source` is resolved against the map's URL. */
export interface OriginalPosition {
    source: string;
    line: number;
    column: number;
}
export interface SourceMap {
    originalPositionFor(line: number, column: number): OriginalPosition | null;
}
/**
 * Decodes `mappings` into one array per generated line. Each segment is four
 * numbers: generated column, source index (-1 if unmapped), original line,
 * original column (all 0-based).
 */
export declare function decodeMappings(mappings: string): Int32Array[];
/** `mapUrl` is the URL the map was loaded from (or the script URL for inline maps). */
export declare function parseSourceMap(raw: RawSourceMap, mapUrl: string): SourceMap;
/** The last `sourceMappingURL` comment in a script. */
export declare function extractSourceMappingUrl(code: string): string | null;
export declare function decodeDataUrl(url: string): string;
