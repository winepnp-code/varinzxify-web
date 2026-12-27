import type { Partner } from './partner.auth';
type OrderRow = {
    id: string;
    order_no: string;
    status: string;
    amount_satang: number;
    merchant_ref: string | null;
    created_at: string;
    items: {
        player_uid: string | null;
        player_server: string | null;
        variant: {
            code: string;
        };
        job: Job | Job[] | null;
    }[];
};
type Job = {
    status: string;
    refunded_satang: number | null;
};
declare function view(o: OrderRow): {
    id: string;
    order_no: string;
    reference: string | null;
    package: string;
    player_uid: string | null;
    player_server: string | null;
    amount_satang: number;
    status: "processing" | "refunded" | "succeeded" | "unpaid";
    refunded_satang: number;
    created_at: string;
};
export type PartnerOrder = ReturnType<typeof view>;
export declare const partnerService: {
    /** GET /partner/v1/products — เกมที่เปิดขาย + เซิร์ฟเวอร์ที่ต้องเลือก */
    products(partner: Partner): Promise<{
        live: boolean;
        items: {
            product: string;
            name: string;
            needs_server: boolean;
            servers: {
                value: string;
                name: string;
            }[];
            uid_hint: string;
            packages: number;
        }[];
    }>;
    /** GET /partner/v1/packages?product= — แพ็กเกจ + ราคาที่บัญชีนี้จ่ายจริง (ไม่ส่ง product = ทุกเกม) */
    packages(partner: Partner, product?: string): Promise<{
        live: boolean;
        items: {
            package: string;
            name: string;
            price_satang: number;
            product: string;
        }[];
    }>;
    /** GET /partner/v1/balance */
    balance(partner: Partner): Promise<{
        balance_satang: number;
    }>;
    /** GET /partner/v1/orders/:id — ของพาร์ทเนอร์รายอื่น = 404 */
    get(partner: Partner, id: string): Promise<{
        id: string;
        order_no: string;
        reference: string | null;
        package: string;
        player_uid: string | null;
        player_server: string | null;
        amount_satang: number;
        status: "processing" | "refunded" | "succeeded" | "unpaid";
        refunded_satang: number;
        created_at: string;
    }>;
    /** POST /partner/v1/orders — ตัดกระเป๋าแล้วส่งเติมทันที · Idempotency-Key เดิม = คำสั่งซื้อเดิม */
    order(partner: Partner, rawKey: string | null, input: unknown, ip: string): Promise<{
        id: string;
        order_no: string;
        reference: string | null;
        package: string;
        player_uid: string | null;
        player_server: string | null;
        amount_satang: number;
        status: "processing" | "refunded" | "succeeded" | "unpaid";
        refunded_satang: number;
        created_at: string;
    }>;
};
export {};
