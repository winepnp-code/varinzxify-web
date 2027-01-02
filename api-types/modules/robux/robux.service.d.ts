import { type Actor } from '../../common/guards/actor.guard';
export declare const robuxService: {
    /** GET /robux — แพ็กเกจที่เปิดขาย (packages ว่าง = ยังไม่ได้ตั้งร้าน) · ตัวแทนเห็นราคาส่ง ยอดตัดจริงคิดที่ place_order */
    shop(actor?: Actor | null): Promise<{
        live: boolean;
        name: string;
        description: string | null;
        packages: {
            variant_id: string;
            robux: number;
            name: string;
            price_satang: number;
            retail_satang: number;
        }[];
    }>;
    /** POST /robux/check — ปุ่ม "ตรวจชื่อ" ก่อนจ่ายเงิน */
    check(actor: Actor | null, input: unknown): Promise<{
        eligible: boolean;
        message: string;
    }>;
    /** POST /robux/orders — ตรวจผู้รับซ้ำ → หักยอดเงิน → เข้าคิวส่งทันที */
    order(actor: Actor | null, input: unknown, /** สแกนจ่าย (modules/scan-pay): ยังไม่ตัดเงิน */ hold?: boolean): Promise<{
        order_id: string;
        order_no: string;
        amount_satang: number;
        status: import("../../database").OrderStatus;
    }>;
    /** GET /admin/robux — สถานะการเชื่อมต่อ + แพ็กเกจ (ไม่คืนค่าคีย์) */
    overview(actor: Actor | null): Promise<{
        configured: boolean;
        webhook_configured: boolean;
        connected: boolean | null;
        enabled: boolean;
        webhook_url: string;
        category_id: string | null;
        packages: {
            robux: number;
            price_satang: number;
            cost_satang: number;
            agent_satang: number | null;
            active: boolean;
        }[];
    }>;
    /** PUT /admin/robux/connection — คีย์/สวิตช์ (ผู้ดูแลสูงสุด) ลองคีย์กับ FluxGate ก่อนบันทึก */
    saveConnection(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    /** PUT /admin/robux/packages — บันทึกตารางแพ็กเกจทั้งชุด · จำนวนที่ลบออก = ปิดขาย (คำสั่งซื้อเก่ายังอ้างถึงได้) */
    savePackages(actor: Actor | null, input: unknown): Promise<{
        product_id: string;
        packages: number;
    }>;
};
