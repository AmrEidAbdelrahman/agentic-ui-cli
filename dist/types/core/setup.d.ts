import type { NoteDetails } from './types.js';
export declare function browserInfo(): Promise<NonNullable<NoteDetails['browser']>>;
export declare function osName(platform: string, version: string): string;
/** `zoom`: the browser's zoom, when the caller can read it (a page can't). */
export declare function displayInfo(zoom?: number | null): NonNullable<NoteDetails['display']>;
export declare function localeInfo(): NonNullable<NoteDetails['locale']>;
export declare function preferencesInfo(): NonNullable<NoteDetails['preferences']>;
export declare function networkInfo(): NonNullable<NoteDetails['network']>;
export declare function scrollInfo(): NonNullable<NoteDetails['scroll']>;
/** All of the setup at once. Parts that fail are left out. */
export declare function setupDetails(): Promise<Pick<NoteDetails, 'browser' | 'display' | 'locale' | 'preferences' | 'network' | 'scroll'>>;
