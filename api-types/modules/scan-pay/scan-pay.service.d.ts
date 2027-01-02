import { type Actor } from '../../common/guards/actor.guard';
import { type CreditRules } from '../wallet/credit-rules';
/** ยอด QR ที่หักค่าธรรมเนียมแล้วพอจ่ายราคาสินค้า และไม่ต่ำกว่าขั้นต่ำของร้าน (ส่วนเกินอยู่ในกระเป๋า) */
export declare function scanAmount(rules: CreditRules, price: number): number;
/** เงินเข้าแล้ว → ซื้อให้ · เรียกซ้ำ/พร้อมกันได้ (ล็อกด้วย locked_until) */
export declare function runScanPay(topupId: string): Promise<void>;
/** เงินเข้าแล้วแต่ยังไม่ได้ซื้อ (webhook หลุด/ลองใหม่) ← cron wallet-credit */
export declare function sweepScanPay(): Promise<{
    checked: number;
    errors: number;
}>;
export declare const scanPayService: {
    /** GET /scan-pay — เปิดให้สแกนจ่ายไหม + ขั้นต่ำ/ค่าธรรมเนียม · ยังไม่ได้อัปเดตฐานข้อมูล = ปิดไว้ */
    options(actor: Actor | null): Promise<{
        available: boolean;
        min_satang: number;
        max_satang: number;
        fee_bps: number;
    }>;
    /** POST /scan-pay — { kind, request_id, input } input = ข้อมูลเดียวกับที่ส่งตอนซื้อด้วยยอดเงิน */
    start(actor: Actor | null, body: unknown, ip: string): Promise<{
        id: string;
    }>;
    /** GET /scan-pay/:id — หน้าจ่ายเงินถามซ้ำ: เงินเข้าแล้วซื้อให้เลยถ้ายังไม่ได้ซื้อ (เจ้าของเท่านั้น) */
    status(actor: Actor | null, id: string): Promise<{
        id: string;
        kind: "cart" | "discord" | "game" | "line" | "pair" | "premium" | "robux";
        title: string;
        status: "cancelled" | "done" | "expired" | "failed" | "processing" | "review" | "waiting";
        message: string | null;
        price_satang: number;
        /** เงินที่เหลืออยู่ในกระเป๋าหลังซื้อสำเร็จ (เศษสตางค์ของ QR หรือยอดขั้นต่ำ) */
        extra_satang: number;
        order_id: string | null;
        /** ยังรอดูว่ามีเงินเข้าตามมาไหม → หน้าเว็บถามสถานะต่อ */
        checking: boolean;
        topup: {
            expires_at: string;
            qr_url: string | null;
            id: string;
            method: "promptpay" | "truemoney";
            amount_satang: number;
            fee_bps: number;
            fee_satang: number;
            net_satang: number;
            reference_no: string | null;
            receiver_name: string | null;
            sandbox: boolean;
            exact_amount: boolean;
            status: "approved" | "expired" | "pending" | "reconcile" | "rejected";
            authorize_uri: string | null;
        };
    }>;
    /**
     * POST /scan-pay/:id/cancel — ลูกค้าไม่จ่ายแล้ว: คืนของทันที · ตรวจกับธนาคารก่อน เงินเข้าแล้ว = ซื้อให้ตามเดิม
     *   QR ที่บันทึกไว้ยังโอนได้จนบิลหมดอายุ เงินที่ตามมาจึงเข้ากระเป๋าและแจ้งเตือน (ไม่ซื้อให้)
     */
    cancel(actor: Actor | null, id: string): Promise<{
        id: string;
        kind: "cart" | "discord" | "game" | "line" | "pair" | "premium" | "robux";
        title: string;
        status: "cancelled" | "done" | "expired" | "failed" | "processing" | "review" | "waiting";
        message: string | null;
        price_satang: number;
        /** เงินที่เหลืออยู่ในกระเป๋าหลังซื้อสำเร็จ (เศษสตางค์ของ QR หรือยอดขั้นต่ำ) */
        extra_satang: number;
        order_id: string | null;
        /** ยังรอดูว่ามีเงินเข้าตามมาไหม → หน้าเว็บถามสถานะต่อ */
        checking: boolean;
        topup: {
            expires_at: string;
            qr_url: string | null;
            id: string;
            method: "promptpay" | "truemoney";
            amount_satang: number;
            fee_bps: number;
            fee_satang: number;
            net_satang: number;
            reference_no: string | null;
            receiver_name: string | null;
            sandbox: boolean;
            exact_amount: boolean;
            status: "approved" | "expired" | "pending" | "reconcile" | "rejected";
            authorize_uri: string | null;
        };
    }>;
};
