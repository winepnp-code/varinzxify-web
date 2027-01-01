import { type Actor } from '../../common/guards/actor.guard';
import { type PageLink } from './customer-ai';
export declare const clean: (input: string) => string;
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
        from: string;
        to: string;
        sales: number;
        profit: number | null;
        orders: number;
    }>;
    /**
     * แชตลอยหน้าร้าน: สมาชิกที่ไม่ได้ปิด AI → AI ตอบทุกเรื่องของร้านจากข้อมูลสาธารณะ (customer-ai.ts)
     *   ผู้เยี่ยมชม / ปิด AI / ครบโควตา / โมเดลล่ม → คู่มือร้านแบบเดิม
     */
    storefront(actor: Actor | null, input: unknown): Promise<{
        answer: string;
        links: PageLink[];
        note?: string;
    }>;
    chat(actor: Actor | null, input: unknown, admin: boolean): Promise<{
        mode: 'work';
        answer: string;
        sources: string[];
        links: ("orders" | "stock")[];
        financial: "month" | "today" | "week" | "yesterday" | undefined;
    } | {
        quota?: undefined;
        remaining?: undefined;
        answer: string;
        sources: string[];
        mode: 'work';
        pages?: undefined;
    } | {
        quota?: undefined;
        remaining?: undefined;
        answer: string;
        pages: PageLink[];
        sources: never[];
        mode: 'guide';
    } | {
        quota?: undefined;
        answer: string;
        pages: PageLink[];
        sources: never[];
        mode: 'ai';
        remaining: number;
    } | {
        pages?: undefined;
        answer: string;
        sources: string[];
        mode: 'guide';
        quota: "store" | "user";
        remaining: number;
    } | {
        quota?: undefined;
        remaining?: undefined;
        pages?: undefined;
        answer: string;
        sources: string[];
        mode: 'guide';
        unavailable?: boolean | undefined;
    } | {
        mode: 'work';
        answer: string;
        sources: string[];
        links: ("orders" | "stock")[];
        financial: "month" | "today" | "week" | "yesterday" | undefined;
        quota?: undefined;
        pages?: undefined;
        routedByAi: boolean;
        remaining: number;
    } | {
        quota?: undefined;
        pages?: undefined;
        answer: string;
        sources: string[];
        mode: 'ai';
        remaining: number;
    }>;
};
