import { type Actor } from '../../common/guards/actor.guard';
export declare function syncDiscordGiftCatalog(): Promise<number>;
export declare function workDiscordGifts(): Promise<number>;
export declare function receiveDiscordGift(request: Request): Promise<boolean>;
export declare const discordGifts: {
    list(): Promise<{
        enabled: boolean;
        products: {
            sku: string;
            name: string;
            image_url: string | null;
            reference_satang: number | null;
            sale_satang: number;
        }[];
    }>;
    buy(actor: Actor | null, input: unknown): Promise<{
        order_id: string;
    }>;
    order(actor: Actor | null, id: string): Promise<{
        order_no: string;
        status: "processing" | "queued" | "refunded" | "review" | "succeeded";
        gift_url: string | null;
    }>;
    admin(actor: Actor | null, search?: string): Promise<{
        enabled: boolean;
        configured: boolean;
        balance: {
            balance: number;
            workerOnline: boolean;
        } | null;
        queue: {
            attempts: any;
            created_at: any;
            order_id: any;
            reason: any;
            sku: any;
            status: any;
        }[];
        catalog: {
            sku: string;
            name: string;
            image_url: string | null;
            reference_satang: number | null;
            cost_satang: number;
            sale_satang: number | null;
            active: boolean;
            checked_at: string;
            suggested_satang: number | null;
        }[];
    }>;
    save(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    recheck(actor: Actor | null, id: string): Promise<{
        updated: any;
    }>;
};
