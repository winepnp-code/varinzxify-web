import { type OrderGroup } from './order-groups';
import type { OrderView } from './types/order.type';
export declare const ORDER_VIEW = "id, order_no, kind, email, status, subtotal_satang, discount_satang, amount_satang, payment_method,\n  reserved_until, paid_at, delivered_at, created_at, user_id,\n  items:order_items(id, quantity, unit_price_satang, player_uid, player_server, bill_amount_satang, delivered_at, delivery_note,\n    requires_delivery_login, delivery_mode_snapshot, game_delivery:game_delivery_jobs(status), line_sticker_delivery:line_sticker_deliveries(status),\n    variant:product_variants(name, duration_days, warranty_days, lead_days_min, lead_days_max, form_template_id, product:products(slug, name, kind, category:categories(slug)))),\n  payments(id, method, status, qr_url, authorize_uri, expires_at)";
type Row = OrderView & {
    user_id: string | null;
};
export declare const orderRepository: {
    placeOrder(args: {
        userId: string | null;
        email: string;
        items: {
            variant_id: string;
            quantity: number;
            player_uid?: string;
            player_server?: string;
            provider_test?: boolean;
            provider_live?: boolean;
            bill_amount_satang?: number;
            bill_refs?: {
                ref2?: string;
                ref3?: string;
            };
            renewal_of?: string;
            font_upgrade_from?: string;
        }[];
        paymentMethod: string;
        couponCode?: string;
        idempotencyKey: string;
        holdMinutes: number;
    }): Promise<string>;
    byId(id: string): Promise<Row | null>;
    /** คำสั่งซื้อที่จ่ายแล้วของการกดครั้งนี้ (idempotency key) ← order.service checkout */
    paidByKey(userId: string, key: string): Promise<{
        id: string;
        order_no: string;
        amount_satang: number;
    } | null>;
    byNoAndEmail(orderNo: string, email: string): Promise<Row | null>;
    listForUser(userId: string, page: {
        page: number;
        pageSize: number;
    }, group?: OrderGroup): Promise<{
        items: Row[];
        total: number;
    }>;
    listAdmin(q: {
        status?: string;
        q?: string;
        group?: OrderGroup;
        page: number;
        pageSize: number;
    }): Promise<{
        items: {
            id: string;
            order_no: string;
            kind: OrderView['kind'];
            email: string;
            status: OrderView['status'];
            amount_satang: number;
            cost_satang: number;
            payment_method: string;
            created_at: string;
            paid_at: string | null;
            items: {
                name: string;
                quantity: number;
                group: "app" | "discord" | "font" | "line" | "robux" | "topup";
            }[];
        }[];
        total: number;
    }>;
};
export {};
