/**
 * Omise (Opn Payments) REST client แบบบาง ๆ ด้วย fetch
 *
 * ไม่ใช้แพ็กเกจ `omise` บน npm เพราะเวอร์ชันล่าสุด (1.1.0) ดึง @types/node ^8
 * มาเป็น dependency ซึ่งชนกับ @types/node 26 ของโปรเจกต์
 *
 * เอกสาร: https://docs.omise.co/charges-api
 */
export type OmiseChargeStatus = 'pending' | 'successful' | 'failed' | 'expired' | 'reversed';
export interface OmiseCharge {
    object: 'charge';
    id: string;
    livemode: boolean;
    amount: number;
    currency: string;
    status: OmiseChargeStatus;
    paid: boolean;
    authorize_uri: string | null;
    failure_code: string | null;
    failure_message: string | null;
    expires_at: string | null;
    metadata: Record<string, string>;
    source: {
        id: string;
        type: string;
        scannable_code: {
            image: {
                download_uri: string;
            };
        } | null;
    } | null;
}
export declare class OmiseError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(message: string, status: number, code: string);
}
export interface OmiseClientOptions {
    secretKey: string;
    fetch?: typeof fetch;
}
type ChargeTarget = {
    orderId: string;
    topupId?: never;
} | {
    topupId: string;
    orderId?: never;
};
export declare function createOmiseClient({ secretKey, fetch: doFetch, }: OmiseClientOptions): {
    /** สร้างชาร์จ PromptPay แบบ source + charge ในคำขอเดียว คืน URL รูป QR */
    createPromptPayCharge(input: ChargeTarget & {
        amountSatang: number;
        expiresAt?: Date;
    }): Promise<{
        charge: OmiseCharge;
        qrUrl: string;
    }>;
    /** TrueMoney แบบเด้งไปแอป: ลูกค้าต้องถูกพาไปที่ authorize_uri */
    createTrueMoneyCharge(input: ChargeTarget & {
        amountSatang: number;
        returnUri: string;
    }): Promise<{
        charge: OmiseCharge;
        authorizeUri: string;
    }>;
    /**
     * บัตรเครดิต/เดบิต: card token จาก Omise.js หน้าเว็บ (เลขบัตรไม่ผ่านเซิร์ฟเวอร์เรา)
     * บัตรที่ต้องยืนยัน 3-D Secure → มี authorize_uri ให้พาลูกค้าไป · ไม่ต้องยืนยัน = สำเร็จ/ล้มเหลวทันที
     * ใช้โดย: แอปพรีเมียมจ่ายตรง (modules/premium/premium.service.ts buyDirect)
     */
    createCardCharge(input: ChargeTarget & {
        amountSatang: number;
        cardToken: string;
        returnUri: string;
    }): Promise<OmiseCharge>;
    /** คืนเงิน (ทั้งหมดหรือบางส่วน) — PromptPay บางกรณีต้องคืนนอกระบบ ให้ตรวจเงื่อนไข Omise ก่อนเปิดใช้ */
    refund(chargeId: string, amountSatang: number): Promise<{
        object: 'refund';
        id: string;
        amount: number;
        status?: string;
    }>;
    retrieveCharge(chargeId: string): Promise<OmiseCharge>;
};
export type OmiseClient = ReturnType<typeof createOmiseClient>;
export {};
