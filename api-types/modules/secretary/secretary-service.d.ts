import { type Actor } from '../../common/guards/actor.guard';
export declare const secretaryService: {
    adminSettings(actor: Actor | null): Promise<{
        config: {
            name: string;
            provider: "gemini" | "guide" | "ollama";
            customer_enabled: boolean;
            customer_ai: boolean;
            user_daily_limit: number;
            store_daily_limit: number;
            paid_confirmed: boolean;
        };
        usage: {
            mine: number;
            user_limit: number;
            store: number;
            store_limit: number;
        };
        available: {
            guide: boolean;
            gemini: boolean;
            ollama: boolean;
        };
        canConfigure: boolean;
        geminiModel: string | null;
        canReadFinancial: boolean;
    }>;
    testGemini(actor: Actor | null): Promise<{
        connected: boolean;
    }>;
    update(actor: Actor | null, input: unknown): Promise<{
        name: string;
        provider: "gemini" | "guide" | "ollama";
        customer_enabled: boolean;
        customer_ai: boolean;
        user_daily_limit: number;
        store_daily_limit: number;
        paid_confirmed: boolean;
    }>;
    customerSettings(): Promise<{
        name: string;
        enabled: boolean;
        ai: boolean;
        user_daily_limit: number;
        external: boolean;
    }>;
    workPreview(actor: Actor | null): Promise<import("../admin/worklist.service").WorkCounts>;
    financialPreview(actor: Actor | null, input: unknown): Promise<{
        sales: number;
        profit: number | null;
        orders: number;
    }>;
    chat(actor: Actor | null, input: unknown, admin: boolean): Promise<{
        answer: string;
        sources: string[];
        mode: 'work';
        quota?: undefined;
        remaining?: undefined;
        unavailable?: undefined;
    } | {
        answer: string;
        sources: string[];
        mode: 'guide';
        quota?: undefined;
        remaining?: undefined;
        unavailable?: undefined;
    } | {
        answer: string;
        sources: string[];
        mode: 'guide';
        quota: "store" | "user";
        remaining: number;
        unavailable?: undefined;
    } | {
        quota?: undefined;
        answer: string;
        sources: string[];
        mode: 'ai';
        remaining: number;
        unavailable?: undefined;
    } | {
        quota?: undefined;
        remaining?: undefined;
        answer: string;
        sources: string[];
        mode: 'guide';
        unavailable: boolean;
    }>;
};
