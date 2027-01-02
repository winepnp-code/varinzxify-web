import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
import { type PublicLineSticker } from './nethinat.catalog';
import { linePreviewKind } from './line-store.catalog';
type Rate = {
    coins: number;
    cost_satang: number | null;
    retail_markup_satang: number | null;
    reseller_markup_satang: number | null;
    checked_at: string | null;
    previous_cost_satang: number | null;
    cost_changed_at: string | null;
    pending_retail_satang: number | null;
    pending_reseller_satang: number | null;
};
type Sticker = Pick<PublicLineSticker, 'product_code' | 'name' | 'coins' | 'image_url'> & {
    active: boolean;
    linked_catalog: boolean;
    catalog_auto: boolean;
};
declare const rateReasons: {
    awaiting_markup: string;
    awaiting_cost: string;
    price_review: string;
};
type RatePriceReason = keyof typeof rateReasons;
type MissingPriceReason = RatePriceReason | 'verify_on_select' | 'not_for_sale' | 'provider_unavailable';
export declare function refreshLineStickerRates({ checkCredit }?: {
    checkCredit?: boolean | undefined;
}): Promise<{
    updated: number;
    telegramRef?: undefined;
} | {
    updated: number;
    telegramRef: string | null;
}>;
export declare const lineStickers: {
    previews(actor: Actor | null, kind: z.infer<typeof linePreviewKind>, pageParam?: string, query?: string, item?: string): Promise<{
        page: number;
        has_more: boolean;
        catalog_available: boolean;
        selected: ({
            id: string;
            name: string;
            image_url: string | null;
            author: string | null;
            chart?: {
                kind: 'official' | 'creators';
                rank: number | null;
            };
        } & {
            description: string;
            images: string[];
        }) | null;
        reseller: boolean;
        checkout_status: string;
        products: (({
            id: string;
            name: string;
            image_url: string | null;
            author: string | null;
            chart?: {
                kind: 'official' | 'creators';
                rank: number | null;
            };
            coins: number | null;
        } & {
            price_status: 'priced';
            price_satang: number;
            product_code: string;
        }) | ({
            id: string;
            name: string;
            image_url: string | null;
            author: string | null;
            chart?: {
                kind: 'official' | 'creators';
                rank: number | null;
            };
            coins: number | null;
        } & {
            price_status: MissingPriceReason;
            price_satang: null;
            product_code: string;
        }))[];
    } | {
        selected: ({
            id: string;
            name: string;
            image_url: string | null;
            author: string | null;
            chart?: {
                kind: 'official' | 'creators';
                rank: number | null;
            };
        } & {
            description: string;
            images: string[];
        }) | null;
        reseller: boolean;
        checkout_status: string;
        page: number;
        catalog_available: boolean;
        has_more: boolean;
        products: (({
            id: string;
            name: string;
            coins: number | null;
            preview_url: string | null;
            image_url: string | null;
            author: string | null;
        } & {
            price_status: 'priced';
            price_satang: number;
            product_code: string;
        }) | ({
            id: string;
            name: string;
            coins: number | null;
            preview_url: string | null;
            image_url: string | null;
            author: string | null;
        } & {
            price_status: MissingPriceReason;
            price_satang: null;
            product_code: string;
        }))[];
    }>;
    melodies(actor: Actor | null, query?: string, pageParam?: string): Promise<{
        reseller: boolean;
        checkout_status: string;
        products: (({
            id: string;
            name: string;
            author: string | null;
            coins: number | null;
            image_url: string | null;
            preview_url: string | null;
        } & {
            price_status: 'priced';
            price_satang: number;
            product_code: string;
        }) | ({
            id: string;
            name: string;
            author: string | null;
            coins: number | null;
            image_url: string | null;
            preview_url: string | null;
        } & {
            price_status: MissingPriceReason;
            price_satang: null;
            product_code: string;
        }))[];
        page: number;
        catalog_available: boolean;
        has_more: boolean;
    }>;
    catalog(actor: Actor | null, query?: string, source?: string, pageParam?: string, tab?: string): Promise<{
        reseller: boolean;
        catalog_available: boolean;
        checkout_status: string;
        page: number;
        has_more: boolean;
        products: ({
            price_status: 'priced';
            price_satang: number;
            product_code: string;
            name: string;
            coins: number | null;
            active: boolean;
            linked_catalog: boolean;
            catalog_auto: boolean;
            image_url: string | null;
            animation_url: string | null;
            author: string | null;
            groups: ("animated" | "bestseller" | "new" | "sound")[];
        } | {
            price_status: MissingPriceReason;
            price_satang: null;
            product_code: string;
            name: string;
            coins: number | null;
            active: boolean;
            linked_catalog: boolean;
            catalog_auto: boolean;
            image_url: string | null;
            animation_url: string | null;
            author: string | null;
            groups: ("animated" | "bestseller" | "new" | "sound")[];
        })[];
    }>;
    recommendations(actor: Actor | null, value: string): Promise<{
        product_code: string;
        name: string;
        image_url: string | null;
        price_satang: number;
    }[]>;
    quote(actor: Actor | null, value: string): Promise<{
        product_code: string;
        coins: number;
        price_satang: number;
        recipient_check: {
            available: boolean;
            contact_bot_url: null;
            mode: 'friend_link_at_delivery';
        } | {
            available: boolean;
            contact_bot_url: string | null;
            mode: 'verified';
        };
    }>;
    checkRecipient(actor: Actor | null, input: unknown): Promise<{
        display_name: string;
        picture_url: string | null;
        recipient_token: string;
        expires_at: string;
    }>;
    /** สแกนจ่าย (modules/scan-pay): ตรวจราคาและผู้รับก่อนให้ลูกค้าโอน เก็บผู้รับที่ตรวจแล้วไว้ใช้ตอนเงินเข้า · ยังไม่ตัดเงิน */
    prepareBuy(actor: Actor | null, input: unknown): Promise<{
        title: string;
        price_satang: number;
        payload: {
            product_code: string;
            present_message?: string | undefined;
            price_satang: number;
            request_id: string;
            recipient: string;
        };
    }>;
    /** verifiedRecipient = ผู้รับที่ prepareBuy ตรวจแล้ว (ผลตรวจชื่อหมดอายุก่อนเงินเข้าได้) */
    buy(actor: Actor | null, input: unknown, verifiedRecipient?: string): Promise<{
        order_id: string;
    }>;
    status(actor: Actor | null, orderId: string): Promise<{
        order_no: string;
        status: string;
        shop_id: "emojishop" | "melodyshop" | "stickershop" | "themeshop";
        product_code: string | null;
        note: string | null;
    }>;
    admin(actor: Actor | null): Promise<{
        products: Sticker[];
        rates: Rate[];
        price_checks: {
            product_code: string;
            coins: number | null;
            status: string;
            checked_at: string | null;
            price_status: string;
        }[];
        deliveries: {
            order_id: string;
            status: string;
            note: string | null;
            partner_order_no: string | null;
        }[];
    }>;
    priceChecks(actor: Actor | null, input: unknown): Promise<{
        configured: boolean;
        page: number;
        page_size: number;
        total: number;
        items: {
            product_code: string;
            name: string | null;
            coins: number | null;
            checked_at: string | null;
            next_at: string;
            status: 'pending' | 'confirmed' | 'unavailable' | 'retry';
            reason: string | null;
            kind: "sticker" | "theme";
            price_status: string;
        }[];
    }>;
    recheckPrice(actor: Actor | null, value: string): Promise<{
        outcome: "checked" | "recent" | "running";
        item: {
            product_code: string;
            name: string | null;
            coins: number | null;
            checked_at: string | null;
            next_at: string;
            status: 'pending' | 'confirmed' | 'unavailable' | 'retry';
            reason: string | null;
            kind: "sticker" | "theme";
            price_status: string;
        };
    }>;
    saveProduct(actor: Actor | null, input: unknown): Promise<{
        product_code: string;
    }>;
    lookup(actor: Actor | null, query: unknown): Promise<PublicLineSticker>;
    saveMarkup(actor: Actor | null, input: unknown): Promise<{
        coins: number;
    }>;
    savePlannedPrice(actor: Actor | null, input: unknown): Promise<{
        coins: number;
    }>;
    recheck(actor: Actor | null, orderId: string): Promise<{
        queued: boolean;
    }>;
};
export {};
