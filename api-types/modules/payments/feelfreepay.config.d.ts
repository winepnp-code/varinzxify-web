import { type Actor } from '../../common/guards/actor.guard';
export declare const feelFreePaySettings: {
    status(actor: Actor | null): Promise<{
        enabled: boolean;
        has_token: boolean;
        has_query_key: boolean;
        wallet_issues: string[];
        callback_url: string;
        verify_url: string;
    }>;
    save(actor: Actor | null, input: unknown): Promise<{
        enabled: boolean;
        has_token: boolean;
        has_query_key: boolean;
        wallet_issues: string[];
        callback_url: string;
        verify_url: string;
    }>;
};
export declare function feelFreePayForCheckout(): Promise<{
    token: string;
    backgroundUrl: string;
} | null>;
export declare function feelFreePayWalletConfig(): Promise<{
    token: string;
    backgroundUrl: string;
} | null>;
export declare function feelFreePayQueryKey(): Promise<string>;
