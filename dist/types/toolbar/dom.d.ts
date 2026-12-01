type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;
/** Tiny element factory: h('button', { class: 'x', onclick: fn }, 'Label'). */
export declare function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props, ...children: Child[]): HTMLElementTagNameMap[K];
export declare function clear(el: Element): void;
/**
 * Positions an overlay element. Uses the `translate` property, not `transform`: browsers
 * apply `scale` (pin hover, popover entrance) after `transform`, which would scale the
 * position too and fling the element away from where it belongs. `translate` comes after.
 */
export declare function place(el: HTMLElement, x: number, y: number, w?: number, hgt?: number): void;
export {};
