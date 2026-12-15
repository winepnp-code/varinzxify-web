export type TenantPolicy = {
    features: string[];
    valid_until: string | null;
    storage_mb: number;
    ai_daily: number;
};
export declare function tenantPolicy(): Promise<TenantPolicy | null>;
export declare function checkTenantRoute(method: string, path: string, read?: typeof tenantPolicy): Promise<void>;
