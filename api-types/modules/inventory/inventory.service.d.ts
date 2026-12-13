import { type Actor } from '../../common/guards/actor.guard';
import type { DeliveredSecret } from './types/inventory.type';
export declare const inventoryService: {
    /** นำเข้าสต๊อกทีละรายการหรือหลายรายการ — เข้ารหัสก่อนบันทึกทุกแถว */
    import(actor: Actor | null, input: unknown): Promise<{
        inserted: number;
        fulfilled: number;
    }>;
    importCsv(actor: Actor | null, variantId: string, csv: string, batchLabel?: string): Promise<{
        inserted: number;
        fulfilled: number;
    }>;
    lowStock(actor: Actor | null): Promise<import(".").LowStockItem[]>;
    /** ถอดรหัสข้อมูลส่งมอบให้เจ้าของคำสั่งซื้อ (หรือพนักงาน) เท่านั้น — ไม่ cache */
    reveal(actor: Actor | null, orderItemId: string): Promise<DeliveredSecret>;
    confirmFontEmailSent(actor: Actor | null, orderItemId: string): Promise<{
        ok: boolean;
    }>;
    /** แอดมินส่งมอบด้วยตนเอง (โหมด manual) — เข้ารหัสข้อความแล้วผูกกับรายการ */
    deliverManually(actor: Actor | null, orderItemId: string, secret: string): Promise<{
        ok: boolean;
    }>;
};
