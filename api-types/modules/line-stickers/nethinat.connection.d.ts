import { type Actor } from '../../common/guards/actor.guard';
export declare const nethinatConnection: {
    status(actor: Actor | null): Promise<{
        configured: boolean;
        low_balance_baht: number;
    }>;
    save(actor: Actor | null, input: unknown): Promise<{
        configured: boolean;
    }>;
    test(actor: Actor | null): Promise<{
        balance: number;
        currency: "THB";
        rates: {
            coins: number;
            cost_satang: number;
        }[];
    }>;
    balance(actor: Actor | null): Promise<{
        balance: number;
        currency: "THB";
        rates: {
            coins: number;
            cost_satang: number;
        }[];
    }>;
};
export declare function syncNethinatRates(rates: Awaited<ReturnType<typeof readNethinatBalance>>['rates']): Promise<void>;
export declare function nethinatKey(): Promise<string>;
/** เรียก Nethinat จากฝั่ง API เท่านั้น จำกัดปลายทางและป้องกันส่งคีย์ผ่าน redirect */
export declare function nethinatRequest(path: 'balance' | 'order' | 'order_status', body?: Record<string, string>, key?: string): Promise<Response>;
export declare function readNethinatBalance(): Promise<{
    balance: number;
    currency: "THB";
    rates: {
        coins: number;
        cost_satang: number;
    }[];
}>;
export declare function queueNethinatBalanceAlert(balanceBaht: number): Promise<string | null>;
