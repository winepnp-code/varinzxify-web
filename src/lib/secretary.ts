export type Provider = "guide" | "gemini" | "ollama";

export interface SecretarySettings {
    name: string;
    provider: Provider;
    customer_enabled: boolean;
    customer_ai: boolean;
    /** เพดานใช้ AI ต่อบัญชี/ต่อร้าน ต่อวัน (API secretary-quota.ts) */
    user_daily_limit: number;
    store_daily_limit: number;
    /** ร้านยืนยันแล้วว่า Gemini อาจมีค่าใช้จ่าย (ต้องเป็น true ก่อนเลือก Gemini) */
    paid_confirmed: boolean;
}

export interface SecretaryAdmin {
    config: SecretarySettings;
    available: Record<Provider, boolean>;
    canConfigure: boolean;
    geminiModel?: string | null;
    canReadFinancial: boolean;
    /** ยอดใช้ AI วันนี้: ของบัญชีนี้ และทั้งร้าน */
    usage: { mine: number; user_limit: number; store: number; store_limit: number };
}

export interface SecretaryCustomer {
    name: string;
    enabled: boolean;
    ai: boolean;
    external: boolean;
    user_daily_limit: number;
}

export interface SecretaryReply {
    answer: string;
    sources: string[];
    mode: "guide" | "ai" | "work";
    financial?: SalesPeriod;
    links?: ("orders" | "stock")[];
    /** หน้าเว็บที่ AI แนะนำลูกค้า (API ตรวจแล้วว่าเป็นหน้าร้านที่มีจริง) */
    pages?: { label: string; href: string }[];
    routedByAi?: boolean;
    unavailable?: boolean;
    /** ครบโควตาวันนี้ → ตอบจากคู่มือ: user = บัญชีนี้ครบ, store = ทั้งร้านครบ */
    quota?: "user" | "store";
    /** จำนวนครั้งที่ใช้ AI ได้อีกวันนี้ (มีเมื่อขอใช้ AI) */
    remaining?: number;
}

export interface SecretaryMessage {
    message: string;
    previous: string[];
    allowAi: boolean;
}

export type SalesPeriod = "today" | "yesterday" | "week" | "month";

export interface SecretaryFinancial {
    from: string;
    to: string;
    sales: number;
    profit: number | null;
    orders: number;
}

export const PROVIDER_LABEL: Record<Provider, string> = {
    guide: "คู่มือร้าน",
    gemini: "Google Gemini",
    ollama: "Ollama",
};
