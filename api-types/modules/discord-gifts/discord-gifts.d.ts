import { type Actor } from '../../common/guards/actor.guard';
export declare const discordGifts: {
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
