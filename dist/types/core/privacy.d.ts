export declare const DEFAULT_IGNORE_ATTRIBUTE = "data-agentic-ui-ignore";
export declare const TEXT_MAX_LENGTH = 120;
/** Keeps origin and path; drops query and hash, which often carry tokens. */
export declare function sanitizeUrl(url: string): string;
/** Keeps the path of http(s) links only. mailto:, tel: and javascript: are dropped. */
export declare function sanitizeHref(href: string, base: string): string | undefined;
export declare function isIgnored(el: Element, ignoreAttribute?: string): boolean;
/** True for a password field, anything inside one's label, or a label for one. */
export declare function isPasswordRelated(el: Element): boolean;
export declare function allowedAttributes(el: Element, base: string): Record<string, string> | undefined;
