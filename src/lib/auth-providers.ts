import type { StoreSettings } from "@api/modules/settings/types/settings.type";

export const AUTH_PROVIDERS = ["google", "discord", "facebook"] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];
export type AuthProviderSettings = NonNullable<StoreSettings["auth_providers"]>;

const defaults: AuthProviderSettings = { google: true, discord: true, facebook: true };

export function enabledAuthProviders(settings?: Partial<AuthProviderSettings> | null): AuthProvider[] {
    const enabled = { ...defaults, ...settings };
    return AUTH_PROVIDERS.filter((provider) => enabled[provider]);
}
