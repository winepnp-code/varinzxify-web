export type Provider = "guide" | "gemini" | "ollama";

export interface SecretarySettings {
    name: string;
    provider: Provider;
    customer_enabled: boolean;
    customer_ai: boolean;
}

export interface SecretaryAdmin {
    config: SecretarySettings;
    available: Record<Provider, boolean>;
    canConfigure: boolean;
    geminiModel?: string | null;
    canReadFinancial: boolean;
}

export interface SecretaryCustomer {
    name: string;
    enabled: boolean;
    ai: boolean;
    external: boolean;
}

export interface SecretaryReply {
    answer: string;
    sources: string[];
    mode: "guide" | "ai" | "work";
    unavailable?: boolean;
}

export interface SecretaryMessage {
    message: string;
    previous: string[];
    allowAi: boolean;
}

export interface SecretaryFinancial {
    sales: number;
    profit: number | null;
    orders: number;
}

export const PROVIDER_LABEL: Record<Provider, string> = {
    guide: "คู่มือร้าน",
    gemini: "Google Gemini",
    ollama: "Ollama",
};
