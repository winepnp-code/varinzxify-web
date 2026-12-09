export declare function runWepaySync(opts?: {
    ratesLimit?: number;
}): Promise<{
    rates_checked: number;
    updated: number;
    disabled: number;
    enabled: number;
    errors: number;
}>;
