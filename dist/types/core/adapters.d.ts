import type { Adapter, AdapterResult, ComponentInfo } from './types.js';
export declare const DEFAULT_ADAPTER_TIMEOUT_MS = 500;
/**
 * Merges adapter results field by field. Each field comes from the first
 * result (in registration order) that has it. `framework` and `environment`
 * follow the adapter that supplied `hierarchy`.
 */
export declare function mergeComponentInfo(results: Array<AdapterResult | null | undefined>): ComponentInfo | undefined;
/** Holds the registered adapters and remembers which ones detected their framework. */
export declare class AdapterRegistry {
    private readonly adapters;
    private readonly timeoutMs;
    private readonly detected;
    constructor(adapters: Adapter[], timeoutMs?: number);
    /** detect() is re-checked at capture time until it returns true, so late-loading frameworks are picked up. */
    active(): Adapter[];
    resolve(el: Element): Promise<ComponentInfo | undefined>;
    /** Lets active adapters warm their caches. Never throws. */
    prepare(): Promise<void>;
    route(): string | undefined;
}
