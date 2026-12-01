import MagicString from 'magic-string';
export interface TemplateTag {
    /** Offset just after the tag name, where attributes go. */
    insertAt: number;
    /** Offset of the `<`, for line and column. */
    start: number;
    /** Attribute names already on the element. */
    attributes: string[];
}
/** Host elements in a .vue file's template. `null` when it can't be parsed. */
export declare function vueTags(code: string, file: string, root: string): TemplateTag[] | null;
/** Host elements in a .svelte file's markup. `null` when it can't be parsed. */
export declare function svelteTags(code: string, root: string): TemplateTag[] | null;
/** 1-based line and column of each offset, computed in one pass. */
export declare function lineColumns(code: string, offsets: number[]): Map<number, {
    line: number;
    column: number;
}>;
/** Writes `data-source` and `data-component` into each tag that doesn't have them. */
export declare function tagTemplate(code: string, tags: TemplateTag[], attrs: {
    path: string;
    component: string | undefined;
    sourceAttr: string;
    componentAttr: string | false;
}): MagicString | null;
/** `src/ui/Card.vue` → `Card`; `src/ui/Card/index.svelte` → `Card`. */
export declare function componentFromFile(file: string): string | undefined;
