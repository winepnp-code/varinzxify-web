import { type Actor } from '../../common/guards/actor.guard';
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
            amount_satang: any;
            created_at: any;
            id: any;
            note: any;
            status: any;
        }[];
        gateway_topups: {
            id: string;
            amount_satang: number;
            method: 'promptpay' | 'truemoney';
            status: string;
            created_at: string;
        }[];
    }>;
    createTopupUpload(actor: Actor | null, contentType: string): Promise<{
        path: string;
        token: string;
        signed_url: string;
    }>;
    submitTopup(actor: Actor | null, input: unknown): Promise<null>;
    /** ชำระคำสั่งซื้อของตัวเองด้วยยอดเงิน (เรียกจาก paymentService.start) */
    payOrder(userId: string, orderId: string, paymentId: string): Promise<boolean>;
    topupQueue(actor: Actor | null, status: string): Promise<{
        id: string;
        amount_satang: number;
        storage_path: string;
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
    }[]>;
    reviewTopup(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    adjust(actor: Actor | null, userId: string, input: unknown): Promise<{
        balance_satang: number;
    }>;
    history(actor: Actor | null, userId: string, params: Record<string, unknown>): Promise<{
        items: {
            balance_after: any;
            created_at: any;
            delta_satang: any;
            id: any;
            note: any;
            reason: any;
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
};
