import { type Actor } from '../../common/guards/actor.guard';
import { type DiscordKind } from './discord-gift-catalog';
import { type Job } from './discord-gift-delivery';
type Tier = {
    scope: 'single' | 'bundle';
    reference_satang: number;
    cost_satang: number;
    retail_satang: number | null;
    items: number;
    auto_satang: number;
    sale_satang: number | null;
    auto_reseller_satang: number;
    reseller_satang: number | null;
    active: boolean;
};
type AdminProduct = {
    sku: string;
    kind: DiscordKind;
    name: string;
    category: string | null;
    image_url: string | null;
    reference_satang: number | null;
    cost_satang: number;
    sale_satang: number | null;
    active: boolean;
    hidden: boolean;
    listed: boolean;
    price_satang: number | null;
    reseller_satang: number | null;
};
type QueueRow = Pick<Job, 'order_id' | 'sku' | 'status' | 'reason' | 'attempts' | 'created_at'>;
export declare const discordGiftAdmin: {
    overview(actor: Actor | null, input: unknown): Promise<{
        enabled: boolean;
        configured: boolean;
        webhook_configured: boolean;
        balance: {
            balance: number;
            workerOnline: boolean;
        } | null;
        checked_at: string | null;
        tiers: Tier[];
        queue: QueueRow[];
        catalog: AdminProduct[];
        page: number;
        total: number;
        total_pages: number;
    }>;
    /** บันทึกคีย์/สวิตช์เปิดร้าน (ผู้ดูแลสูงสุด) — ลองคีย์กับผู้ให้บริการก่อนบันทึก */
    saveConnection(actor: Actor | null, input: unknown): Promise<{
        enabled: boolean;
    }>;
    /** ราคาขายตามระดับราคา Discord — ช่องว่าง = ราคาอัตโนมัติตามทุน · ปลีก/ส่งต่ำกว่าทุนไม่ได้ และราคาส่งต้องไม่เกินราคาปลีก */
    saveTiers(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    saveProduct(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    recheck(actor: Actor | null, id: string): Promise<{
        updated: boolean;
    }>;
    /** คืนเงินรายการรอตรวจสอบ — ทำได้เฉพาะเมื่อผู้ให้บริการยืนยันว่าไม่มีบิล (กันคืนเงินทั้งที่ของส่งแล้ว) */
    refund(actor: Actor | null, id: string): Promise<{
        refunded: boolean;
    }>;
};
export {};
