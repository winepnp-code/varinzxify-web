import { type Actor } from '../../common/guards/actor.guard';
import { mockGameDeliveryEnabled } from './game-delivery.mock';
export { mockGameDeliveryEnabled };
/**
 * คิวส่งของเติมเกม (ตาราง game_delivery_jobs)
 *   เงินเข้า → trigger ใส่คิว → runGameDelivery() (เรียกทันทีหลังจ่าย + cron /api/cron/deliver-game ทุกนาที)
 *   หยิบงาน claim_game_delivery → ผู้ให้บริการ run() → บันทึกผล settle_game_delivery
 * ผู้ให้บริการจริง: wePAY (modules/game-topup) · FluxGate ส่ง Robux (modules/robux) · ผู้ให้บริการจำลอง: ใช้กับคำสั่งซื้อทดสอบเท่านั้น
 */
export declare function oneGameDelivery<T>(value: T | T[] | null | undefined): T | null;
/** max = จำนวนงานสูงสุดต่อรอบ (หน้าติดตามสถานะ Robux เรียกทีละ 1 → game-topup.service.ts) */
export declare function runGameDelivery(max?: number): Promise<{
    processed: number;
}>;
export type GameDeliveryRow = {
    order_item_id: string;
    status: 'review' | 'queued' | 'processing' | 'succeeded' | 'refunded';
    attempts: number;
    provider_reference: string | null;
    review_reason: string | null;
    route: 'wepay' | 'seller';
    dest_ref: string | null;
    provider_note: string | null;
    refunded_satang: number | null;
    updated_at: string;
    item: {
        provider_sku: string | null;
        player_uid: string | null;
        player_server: string | null;
        unit_price_satang: number;
        order: {
            id: string;
            order_no: string;
        };
    };
};
/** หน้าแอดมิน /admin/game-delivery: งานที่ยังไม่จบ (+ ที่จบล่าสุดเมื่อขอ) */
export declare function gameDeliveryQueue(actor: Actor | null, recent?: boolean): Promise<{
    mockEnabled: boolean;
    live: boolean;
    jobs: GameDeliveryRow[];
}>;
