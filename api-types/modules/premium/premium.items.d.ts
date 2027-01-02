import { type Actor } from '../../common/guards/actor.guard';
export declare const premiumItems: {
    /** GET /admin/premium/stock-items?variant=&q=&status=&sort=&page=&size= · ไม่กรองสถานะ = ซ่อนที่ลบ/ดึงออกแล้ว */
    list(actor: Actor | null, input: Record<string, string | undefined>): Promise<{
        items: {
            id: string;
            ref: string;
            set_id: string;
            slot: number | null;
            status: string;
            text: string;
            missing: string[];
            /** วันหมดอายุสั้นกว่าจำนวนวันที่ขาย: ยังขายตามคิว แล้วแจ้งเจ้าของให้จัดการ */
            too_soon: boolean;
            updated_at: string;
        }[];
        counts: Record<string, number>;
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    /** POST /admin/premium/variants/:id/withdraw { count } — ดึงชิ้นที่จะขายก่อนออกมาใช้เอง แล้วเลิกขายทันที */
    withdraw(actor: Actor | null, id: string, input: unknown): Promise<{
        items: {
            ref: string;
            text: string;
        }[];
    }>;
    /** POST /admin/premium/variants/:id/clear — ลบทุกชิ้นที่ยังไม่ขายของแพ็กเกจ */
    clear(actor: Actor | null, id: string): Promise<{
        removed: number;
    }>;
};
