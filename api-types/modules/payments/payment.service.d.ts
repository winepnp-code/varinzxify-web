import { type Actor } from '../../common/guards/actor.guard';
import type { OrderView } from '../orders/types/order.type';
import { type SlipCheckOutcome } from './slip-check';
import type { PaymentNext } from './types/payment.type';
export declare const paymentService: {
    /** เริ่มชำระเงินตามช่องทางของคำสั่งซื้อ (เรียกครั้งเดียวต่อคำสั่งซื้อ; ถ้ามีอยู่แล้วคืนของเดิม) */
    start(order: Pick<OrderView, 'id' | 'amount_satang' | 'payment_method' | 'reserved_until' | 'payments'> & {
        user_id?: string | null;
    }): Promise<PaymentNext>;
    /** สร้าง URL อัปโหลดสลิป (signed, ใช้ได้ครั้งเดียว) — path ผูกกับผู้ใช้ */
    createSlipUpload(actor: Actor | null, paymentId: string, contentType: string): Promise<{
        path: string;
        token: string;
        signed_url: string;
    }>;
    /** ลูกค้าส่งสลิป → ตรวจอัตโนมัติทันที (ผ่าน = ส่งของเลย) */
    submitSlip(actor: Actor | null, input: unknown): Promise<SlipCheckOutcome>;
    /** สลิปที่รอตรวจของคำสั่งซื้อ (ให้ลูกค้าเห็นสถานะ/เหตุผล) */
    slipStatus(orderId: string): Promise<{
        status: string;
        reason: string | null;
    } | null>;
    /** แอดมินตรวจสลิป → อนุมัติ = ยืนยันชำระเงิน (atomic) */
    reviewSlip(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    /** เปิดดูสลิปผ่าน signed URL อายุสั้น */
    slipUrl(actor: Actor | null, path: string): Promise<{
        url: string;
    }>;
    refund(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
};
