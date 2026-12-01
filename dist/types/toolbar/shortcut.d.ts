declare const MODIFIERS: readonly ['Ctrl', 'Alt', 'Shift', 'Meta'];
type Modifier = (typeof MODIFIERS)[number];
export declare const DEFAULT_SHORTCUT = "Alt+Shift+KeyA";
interface ParsedShortcut {
    mods: Set<Modifier>;
    code: string;
}
export declare function parseShortcut(s: string): ParsedShortcut | null;
interface KeyLike {
    code: string;
    ctrlKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    metaKey: boolean;
}
export declare function matchesShortcut(e: KeyLike, shortcut: string): boolean;
/** Builds a shortcut from a key press, or null for a bare modifier or an unmodified key. */
export declare function shortcutFromEvent(e: KeyLike): string | null;
export declare function formatShortcut(s: string, mac?: boolean): string;
export {};
