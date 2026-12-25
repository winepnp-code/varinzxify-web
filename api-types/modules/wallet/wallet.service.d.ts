import { type Actor } from '../../common/guards/actor.guard';
import { settingsService } from '../settings';
export declare function walletGiftEnabled(): Promise<boolean>;
export declare function bankAccounts(info: Awaited<ReturnType<typeof settingsService.getPublic>>['payment_info']): string[];
/** ช่องทางเติมเงิน: promptpay = สแกนจ่าย · bank = แนบสลิป · gift = ซองทรูมันนี่ · truemoney = จ่ายผ่านแอปทรูมันนี่ */
type TopupMethod = 'promptpay' | 'truemoney' | 'bank' | 'gift';
/**
 * กระเป๋าเงินลูกค้า: เติมเงินด้วยสลิป (แอดมินอนุมัติ) → ใช้ชำระคำสั่งซื้อ
 * ทุกการเปลี่ยนยอดผ่าน RPC wallet_apply (ล็อกแถว + บันทึกประวัติ) เท่านั้น
 */
export declare const walletService: {
    mine(actor: Actor | null): Promise<{
        balance_satang: number;
        transactions: {
            balance_after: any;
            created_at: any;
            delta_satang: any;
            id: any;
            note: any;
            reason: any;
        }[];
        topups: {
            id: string;
            amount_satang: number;
            fee_satang: number;
            fee_bps: number;
            status: string;
            note: string | null;
            review_reason: string | null;
            created_at: string;
            method: "bank" | "gift";
        }[];
        gateway_topups: {
            id: string;
            amount_satang: number;
            fee_satang: number;
            fee_bps: number;
            method: 'promptpay' | 'truemoney';
            created_at: string;
            reference_no: string | null;
            status: string;
        }[];
    }>;
    createTopupUpload(actor: Actor | null, contentType: string): Promise<{
        path: string;
        token: string;
        signed_url: string;
    }>;
    submitTopup(actor: Actor | null, input: unknown): Promise<{
        amount_satang: any;
        created_at: any;
        fee_bps: any;
        fee_satang: any;
        id: any;
        status: any;
    }>;
    giftTopup(actor: Actor | null, input: unknown, confirm: boolean): Promise<{
        amount_satang: number;
        fee_bps: number;
        fee_satang: number;
        net_satang: number;
        id: null;
        status: 'ready';
    } | {
        amount_satang: number;
        fee_bps: number;
        fee_satang: number;
        net_satang: number;
        id: string;
        status: 'approved';
    }>;
    quote(actor: Actor | null, input: unknown): Promise<{
        amount_satang: number;
        fee_bps: number;
        fee_satang: number;
        net_satang: number;
    }>;
    /** ชำระคำสั่งซื้อของตัวเองด้วยยอดเงิน (เรียกจาก paymentService.start) */
    payOrder(userId: string, orderId: string, paymentId: string): Promise<boolean>;
    topupQueue(actor: Actor | null, status: string, search?: string): Promise<{
        id: string;
        amount_satang: number;
        fee_satang: number;
        fee_bps: number;
        trans_ref: string | null;
        review_reason: string | null;
        reviewer: {
            display_name: string | null;
            email: string | null;
        } | null;
        storage_path: string | null;
        status: string;
        note: string | null;
        created_at: string;
        reviewed_at: string | null;
        user: {
            id: string;
            customer_code: string;
            display_name: string | null;
            email: string | null;
        };
        gift_url: string | null;
    }[]>;
    qrQueue(actor: Actor | null, search?: string): Promise<{
        id: string;
        amount_satang: number;
        fee_satang: number;
        verified_amount_satang: number | null;
        provider_charge_id: string;
        external_ref: string | null;
        review_reason: string;
        review_note: string | null;
        reviewed_at: string | null;
        user: {
            email: string | null;
        };
        reviewer: {
            display_name: string | null;
            email: string | null;
        } | null;
    }[]>;
    reviewQr(actor: Actor | null, id: string, input: unknown): Promise<{
        ok: boolean;
    }>;
    reviewTopup(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    adjust(actor: Actor | null, userId: string, input: unknown): Promise<{
        balance_satang: number;
    }>;
    /** GET /admin/customers/:id/topups — ยอดเติมเงินทั้งหมด + 8 ครั้งล่าสุดพร้อมช่องทาง (แผงจัดการสมาชิก) */
    topupSummary(actor: Actor | null, userId: string): Promise<{
        total_satang: number;
        recent: {
            id: string;
            delta_satang: number;
            created_at: string;
            method: TopupMethod | null;
        }[];
    }>;
    /**
     * GET /admin/customers/:id/wallet — ประวัติเงิน + ใครเป็นคนทำ (actor)
     *   ?manual=1 = เฉพาะที่ทีมงานเพิ่ม/หัก/คืนเครดิตเอง (ไม่มีออเดอร์หรือรายการเติมเงินต้นทาง)
     */
    history(actor: Actor | null, userId: string, params: Record<string, unknown>): Promise<{
        items: {
            id: string;
            delta_satang: number;
            balance_after: number;
            reason: string;
            note: string | null;
            created_at: string;
            ref_id: string | null;
            actor: {
                display_name: string | null;
                username: string | null;
                customer_code: string;
            } | null;
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
};
export {};
