export declare const providers: readonly ['guide', 'gemini', 'ollama'];
export type Provider = (typeof providers)[number];
export declare function providerStatus(): {
    guide: boolean;
    gemini: boolean;
    ollama: boolean;
};
export declare function askProvider(provider: Exclude<Provider, 'guide'>, system: string, text: string, maxTokens?: number): Promise<string | null>;
