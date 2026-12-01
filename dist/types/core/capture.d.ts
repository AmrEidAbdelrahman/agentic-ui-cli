import type { Annotation, BuildInfo, ElementInfo, PageInfo, Rect, Target } from './types.js';
import { AdapterRegistry } from './adapters.js';
export declare const AREA_MAX_ELEMENTS = 20;
export declare const SELECTED_TEXT_MAX_LENGTH = 500;
export declare const DEFAULT_STYLE_PROPERTIES: string[];
export interface CaptureOptions {
    registry?: AdapterRegistry;
    ignoreAttribute?: string;
    styleProperties?: string[];
    /** Elements the host owns, such as the toolbar's shadow host, which are never captured. */
    exclude?: (el: Element) => boolean;
}
/** Captures one element, or returns null if it is excluded, ignored, or a password field. */
export declare function captureElement(el: Element, opts?: CaptureOptions): Promise<ElementInfo | null>;
export declare function elementTarget(els: Element[], opts?: CaptureOptions): Promise<Target | null>;
export declare function textTarget(range: Range, opts?: CaptureOptions): Promise<Target | null>;
/** The outermost elements fully inside `rect`, up to 20 in document order. */
export declare function areaTarget(rect: Rect, doc?: Document, opts?: CaptureOptions): Promise<Target>;
export declare function pageInfo(win?: Window, registry?: AdapterRegistry): PageInfo;
/** The route in a URL's hash, for apps that route there ("#/orders/12", "#!/orders"); '' for an ordinary anchor. */
export declare function hashRoute(hash: string): string;
/**
 * Whether a note was made on the page at `href`. Selectors repeat across pages (a layout's
 * header, the same card on two lists), so a note only attaches on its own page: the same
 * origin and path, the same hash route when the note recorded one, and the same values for
 * the URL parameters the site keeps (its details' `query`), e.g. ?page=orders.
 */
export declare function onPage(a: Pick<Annotation, 'page' | 'details'>, href: string, opts?: {
    anyOrigin?: boolean;
}): boolean;
export declare function uuid(): string;
export declare function createAnnotation(input: {
    comment: string;
    page: PageInfo;
    target: Target;
    build?: BuildInfo;
    extensions?: Record<string, unknown>;
}): Annotation;
