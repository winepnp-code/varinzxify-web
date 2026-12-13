export type PriceCheck = {
    product_code: string;
    name: string | null;
    coins: number | null;
    checked_at: string | null;
    next_at: string;
    lease: string | null;
    status: 'pending' | 'confirmed' | 'unavailable' | 'retry';
    reason: string | null;
};
export declare const PRICE_CHECK_FIELDS = "product_code,name,coins,checked_at,status,next_at,lease,reason";
export declare function queuedStickerCoins(codes: string[], observed: Map<string, number>, names?: Map<string, string>): Promise<Map<string, number>>;
export declare function runSingleLinePriceCheck(code: string): Promise<{
    readonly outcome: "checked" | "recent" | "running";
    readonly row: PriceCheck;
}>;
export declare function runLineStickerPriceChecks(): Promise<number>;
