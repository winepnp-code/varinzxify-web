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
interface BalanceHolder {
    id: string;
    username: string | null;
    display_name: string | null;
    customer_code: string;
    balance_satang: number;
}
export declare const adminService: {
    /** ภาพรวมหน้าร้านและกระเป๋าเงิน แยกจากยอดขายที่เลือกช่วงวันได้ */
    dashboardSummary(actor: Actor | null): Promise<{
        report_day: string;
        members: number;
        products: number;
        in_stock: number;
        money: {
            holders: number;
            balance_satang: number;
            today_satang: number;
            week_satang: number;
            month_satang: number;
            total_satang: number;
        } | null;
    }>;
    /** อ่านข้อมูลสมาชิกเฉพาะตอนเปิดรายชื่อ เรียงยอดเท่ากันด้วย id เพื่อให้แบ่งหน้าได้คงที่ */
    balanceHolders(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: BalanceHolder[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    dashboard(actor: Actor | null, day?: string): Promise<DashboardStats>;
    /** ยอดขาย + จำนวนออเดอร์รายวัน (ครบทุกวัน วันที่ไม่มียอด = 0) → Dashboard กราฟแท่ง/กราฟคลื่น */
    salesSeries(actor: Actor | null, days?: number): Promise<{
        sales_satang: number;
        orders: number;
        date: string;
    }[]>;
    /**
     * สัดส่วนยอดขาย N วัน (กราฟวงกลม Dashboard) ← GET /admin/sales-mix?days=
     * by_payment = ตามวิธีชำระเงิน · by_kind = ตามประเภทสินค้า (app/line/robux/discord/game/font/...) · ออเดอร์สมาชิก = membership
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
export {};
