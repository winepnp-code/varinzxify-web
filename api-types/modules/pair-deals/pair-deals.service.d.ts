import { type Actor } from '../../common/guards/actor.guard';
export type PairApp = {
    variant_id: string;
    product_id: string;
    product_name: string;
    variant_name: string;
    slug: string;
    icon: string | null;
    image_path: string | null;
    duration_days: number | null;
};
type PairVariant = PairApp & {
    retail_satang: number;
    agent_satang: number;
    cost_satang: number | null;
    available: number;
};
export declare const pairDeals: {
    /** GET /pair-deals?product= — คู่ที่ซื้อได้ตอนนี้ ในราคาของคนที่เปิดดู (ไม่มีต้นทุน/กำไร) */
    list(actor: Actor | null, product?: string): Promise<{
        id: string;
        name: string | null;
        ends_at: string | null;
        tier: 'retail' | 'reseller';
        available: number;
        apps: [PairApp, PairApp];
        base_satang: number;
        off_satang: number;
        price_satang: number;
    }[]>;
    /** POST /pair-deals/buy — ซื้อทั้งคู่ด้วยยอดเงิน ได้ครบ 2 แอปหรือไม่หักเงินเลย */
    buy(actor: Actor | null, body: unknown): Promise<{
        order_id: string;
        order_no: string;
        amount_satang: number;
        existing: boolean;
    }>;
    /** สแกนจ่าย (scan-pay.kinds.ts → pair): กันของทั้งคู่และล็อกราคาไว้ → id คำสั่งซื้อ */
    hold(actor: Actor | null, body: unknown): Promise<string>;
    /** ชื่อ 2 แอปของคำสั่งซื้อ (หัวข้อหน้า QR) */
    title(orderId: string): Promise<string>;
    /** GET /admin/pair-deals — คู่ทั้งหมด + ยอดขาย + แพ็กเกจที่เลือกจับคู่ได้ (มีต้นทุน จึงเฉพาะหลังบ้าน) */
    admin(actor: Actor | null): Promise<{
        deals: {
            id: string;
            name: string | null;
            variant_a: string;
            variant_b: string;
            retail_off_satang: number;
            agent_off_satang: number;
            min_profit_satang: number;
            active: boolean;
            ends_at: string | null;
            label_a: string;
            label_b: string;
            sold: {
                orders: number;
                amount: number;
                profit: number;
            };
        }[];
        variants: PairVariant[];
    }>;
    /** POST /admin/pair-deals · PUT /admin/pair-deals/:id */
    save(actor: Actor | null, body: unknown, id?: string): Promise<{
        id: string;
    }>;
    /** DELETE /admin/pair-deals/:id — ออเดอร์เก่าไม่เปลี่ยน (orders.pair_deal_id เป็นค่าว่าง) */
    remove(actor: Actor | null, id: string): Promise<{
        id: string;
    }>;
};
export {};
