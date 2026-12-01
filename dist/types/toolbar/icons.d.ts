declare const PATHS: {
    readonly cursor: '<path d="M4.04 4.04 10.5 20l2.3-6.7 6.7-2.3z"/><path d="m13.5 13.5 5 5"/>';
    readonly notes: '<path d="M21 14.5a2 2 0 0 1-2 2H8l-5 4.5V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 8.5h8M8 12h5"/>';
    readonly send: '<path d="M14.5 21.2a.6.6 0 0 0 1.1-.05l6.3-18.4a.6.6 0 0 0-.75-.75L2.8 8.3a.6.6 0 0 0-.05 1.1l7.6 3.06a2 2 0 0 1 1.1 1.1z"/><path d="m21.8 2.2-10.9 10.9"/>';
    readonly download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>';
    /** A coding agent, e.g. Claude Code over MCP. */
    readonly agent: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>';
    /** An issue tracker, e.g. Jira. */
    readonly tracker: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M12 8l4 4-4 4-4-4z"/>';
    readonly copy: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/>';
    readonly sliders: '<path d="M20 7h-9M14 17H4"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>';
    readonly chevron: '<path d="m9 18 6-6-6-6"/>';
    readonly back: '<path d="m15 18-6-6 6-6"/>';
    readonly more: '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>';
    readonly camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>';
    readonly x: '<path d="M18 6 6 18M6 6l12 12"/>';
    readonly trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>';
    readonly code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>';
    readonly text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>';
    readonly area: '<path d="M5 3a2 2 0 0 0-2 2M19 3a2 2 0 0 1 2 2M21 19a2 2 0 0 1-2 2M5 21a2 2 0 0 1-2-2M9 3h1.5M9 21h1.5M13.5 3H15M13.5 21H15M3 9v1.5M21 9v1.5M3 13.5V15M21 13.5V15"/>';
    readonly layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>';
    readonly check: '<path d="M20 6 9 17l-5-5"/>';
    readonly alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>';
    readonly sparkle: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/>';
    readonly warning: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>';
    /** A failed request: up and down arrows. */
    readonly network: '<path d="M7 3v14M3 13l4 4 4-4M17 21V7M13 11l4-4 4 4"/>';
    /** Flow: record the tab. */
    readonly record: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>';
    readonly stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>';
    readonly unlink: '<path d="m18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71M5.17 11.75l-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71M8 2v3M2 8h3M16 22v-3M22 16h-3"/>';
};
export type IconName = keyof typeof PATHS;
export declare function icon(name: IconName, size?: number): SVGSVGElement;
export {};
