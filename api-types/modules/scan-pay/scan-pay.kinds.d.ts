/**
 * สินค้าแต่ละแบบที่สแกนจ่ายได้ → เตรียมก่อนสร้าง QR (prepare) และซื้อจริงเมื่อเงินเข้า (buy)
 *   cart / game / robux  = สร้างคำสั่งซื้อรอจ่ายไว้ก่อน (จองราคา คูปอง สต๊อก) เงินเข้าแล้วตัดจากกระเป๋า
 *   line / discord / premium = ระบบเดิมตัดเงินกับสั่งของในธุรกรรมเดียว จึงตรวจราคาไว้ก่อน แล้วสั่งซื้อตอนเงินเข้า
 * ทุก buy ทำซ้ำได้ด้วย request_id เดิม = ได้คำสั่งซื้อเดิม ไม่ตัดเงินซ้ำ
 */
import type { Actor } from '../../common/guards/actor.guard';
export declare const SCAN_KINDS: readonly ['cart', 'game', 'robux', 'line', 'discord', 'premium'];
export type ScanKind = (typeof SCAN_KINDS)[number];
type Input = Record<string, unknown>;
export type Prepared = {
    title: string;
    price_satang: number;
    payload: Input;
    order_id: string | null;
};
export type Purchase = {
    user_id: string;
    request_id: string;
    price_satang: number;
    order_id: string | null;
    payload: Input;
};
export declare const releaseHeld: (orderId: string) => Promise<void>;
export declare const SCAN_PURCHASE: Record<ScanKind, {
    /** เส้นทางซื้อปกติของสินค้านี้ → ใช้กติกาเปิด/ปิดของเว็บเช่าชุดเดียวกัน (rental/tenant.ts) */
    route: string;
    prepare: (actor: Actor, input: Input, ip: string) => Promise<Prepared>;
    buy: (actor: Actor, p: Purchase) => Promise<string>;
}>;
export {};
