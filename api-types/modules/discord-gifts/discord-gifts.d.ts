import { type Actor } from '../../common/guards/actor.guard';
export declare const discordGifts: {
    /** สแกนจ่าย (modules/scan-pay): ตรวจว่าขายได้และราคาตรง ก่อนให้ลูกค้าโอน · ยังไม่ตัดเงิน */
    prepareBuy(actor: Actor | null, input: unknown): Promise<{
        title: string;
        price_satang: number;
        payload: {
            sku: string;
            expected_satang: number;
            request_id: string;
        };
    }>;
    buy(actor: Actor | null, input: unknown): Promise<{
        order_id: string;
    }>;
    order(actor: Actor | null, id: string): Promise<{
        order_no: string;
        status: "processing" | "queued" | "refunded" | "review" | "succeeded";
        product: {
            name: string;
            kind: string;
            image_url: string | null;
        } | null;
        note: string | null;
        gift_url: string | null;
    }>;
};
