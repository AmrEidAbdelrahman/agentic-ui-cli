export declare function crc32(data: Uint8Array): number;
export interface ZipEntry {
    name: string;
    data: Uint8Array | string;
}
export declare function zip(entries: ZipEntry[], when?: Date): Uint8Array;
export declare function concat(parts: Uint8Array[]): Uint8Array;
