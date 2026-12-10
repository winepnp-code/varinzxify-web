import { type Actor } from '../../common/guards/actor.guard';
export interface DashboardStats {
    sales_satang: number;
    orders: number;
    gross_profit_satang: number | null;
    new_members: number;
    pending_slips: number;
    open_claims: number;
    low_stock: number;
}
export declare const adminService: {
    dashboard(actor: Actor | null, day?: string): Promise<DashboardStats>;
    /** ยอดขาย + จำนวนออเดอร์รายวัน (ครบทุกวัน วันที่ไม่มียอด = 0) → Dashboard กราฟแท่ง/กราฟคลื่น */
    salesSeries(actor: Actor | null, days?: number): Promise<{
        sales_satang: number;
        orders: number;
        date: string;
    }[]>;
    /**
     * สัดส่วนยอดขาย N วัน (กราฟวงกลม Dashboard) ← GET /admin/sales-mix?days=
     * by_payment = ตามวิธีชำระเงิน · by_kind = ตามประเภทสินค้า (app/game/font/...) · ออเดอร์สมาชิก = membership
     * นับเฉพาะออเดอร์ที่ชำระแล้วและไม่ใช่ออเดอร์ทดสอบ
     */
    salesMix(actor: Actor | null, days?: number): Promise<{
        days: number;
        by_payment: import("./dashboard-math").MixSlice[];
        by_kind: import("./dashboard-math").MixSlice[];
    }>;
    auditLogs(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: {
            action: any;
            actor_id: any;
            created_at: any;
            id: any;
            record_id: any;
            table_name: any;
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    /** กำหนดบทบาทพนักงาน (Super Admin เท่านั้นที่มี staff.manage) */
    setRole(actor: Actor | null, userId: string, role: 'admin' | 'staff' | 'customer', grant: boolean): Promise<{
        ok: boolean;
    }>;
};
