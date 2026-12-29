/**
 * ตรวจสลิปโอนเงินอัตโนมัติ (Thai bank transfer slip verification)
 *
 * ผู้ให้บริการตรวจกับธนาคารต้นทางแล้วคืนข้อมูลรายการโอน — การ "รับยอด" เป็นหน้าที่ของเรา:
 * ยอดต้องตรง, บัญชีปลายทางต้องเป็นของร้าน, เวลาโอนต้องสมเหตุสมผล, transRef ต้องไม่เคยใช้ (unique ในฐานข้อมูล)
 * ข้อมูลไม่ครบหรือไม่แน่ใจ = ไม่อนุมัติอัตโนมัติ ส่งให้แอดมินตรวจ
 */
export interface NormalizedSlip {
    transRef: string;
    amountSatang: number;
    transferredAt: Date | null;
    sendingBank: string | null;
    /** ชื่อผู้โอน (ธนาคารอาจตัดท้ายหรือปิดบางตัว) ใช้เทียบชื่อบริษัทตอนขอใบกำกับภาษี */
    senderName?: string | null;
    receiver: {
        name: string | null;
        account: string | null;
        proxy: string | null;
    };
    raw: unknown;
}
export type SlipVerifyResult = {
    status: 'verified';
    slip: NormalizedSlip;
}
/** QR อ่านไม่ได้ / ไม่ใช่สลิป / ไม่พบรายการ */
 | {
    status: 'invalid';
    reason: string;
}
/** ธนาคารยังไม่พร้อม (เช่น ธนาคารที่ส่งผลช้า) — ให้ลองตรวจใหม่ภายหลัง */
 | {
    status: 'retry_later';
    reason: string;
    retryAfterMinutes: number;
}
/** บริการตรวจใช้ไม่ได้ (โควต้าหมด, คีย์ผิด) — ส่งให้แอดมินตรวจเอง */
 | {
    status: 'unavailable';
    reason: string;
};
export interface SlipVerifier {
    readonly name: string;
    verify(input: {
        image: Blob;
        filename: string;
    }): Promise<SlipVerifyResult>;
}
export declare function createSlipOkVerifier(opts: {
    branchId: string;
    apiKey: string;
    fetch?: typeof fetch;
    timeoutMs?: number;
}): SlipVerifier;
export declare function parseSlipOkData(d: Record<string, unknown>): SlipVerifyResult;
export declare function mapSlipOkError(code: number | undefined, message: string | undefined, data?: Record<string, unknown>): SlipVerifyResult;
export declare function createRdcwVerifier(opts: {
    clientId: string;
    clientSecret: string;
    fetch?: typeof fetch;
    timeoutMs?: number;
}): SlipVerifier;
/** อ่านผลที่ไม่มีเอกสารรูปแบบแน่นอน — ต้องพบ transRef + amount ชัดเจนเท่านั้น */
export declare function parseLooseSlip(body: Record<string, unknown>): SlipVerifyResult;
/** เทียบเลขบัญชี/พร้อมเพย์ที่ถูกปิดบางหลัก (เช่น xxx-x-x5678-x) กับเลขของร้าน */
export declare function maskedMatches(masked: string | null, expected: string): boolean;
export interface SlipAcceptance {
    expectedAmountSatang: number;
    /** เลขบัญชีธนาคาร/พร้อมเพย์ของร้าน (อย่างน้อย 1 ค่า) */
    receiverAccounts: string[];
    /** เวลาสร้างคำสั่งซื้อ — สลิปที่โอนก่อนหน้านี้นานเกินไปไม่รับอัตโนมัติ */
    orderCreatedAt: Date;
    maxAgeMinutes: number;
    now?: Date;
}
export declare function acceptSlip(slip: NormalizedSlip, rule: SlipAcceptance): {
    ok: true;
} | {
    ok: false;
    reasons: string[];
};
