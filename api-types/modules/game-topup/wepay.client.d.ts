/** ตั้งค่าครบพอจะใช้จริงไหม (ชื่อผู้ใช้ + รหัสผ่าน + รหัสลับ webhook + URL API สาธารณะ) */
export declare function wepayConfigured(): boolean;
/** ชื่อ env ที่ยังขาด (หน้าแอดมินแสดงให้เจ้าของร้านตั้งค่า) — ไม่คืนค่าจริง */
export declare function missingWepayEnv(): string[];
/** URL ที่ wePAY เรียกกลับมาแจ้งผล (มีรหัสลับใน query กันคนอื่นปลอมผล) */
export declare function wepayCallbackUrl(): string;
export type PayDecision = 'accepted' | 'duplicate' | 'retry' | 'review' | 'reject';
export declare const WEPAY_CODES: Record<string, string>;
export declare function wepayMessage(code: string | undefined): string;
export declare function payDecision(code: string | undefined): PayDecision;
export declare const wepay: {
    /** ยอดเงินคงเหลือในบัญชี wePAY ของร้าน (บาท) */
    balance(): Promise<{
        ledger: number;
        available: number;
    }>;
    /** สั่งเติมเกม — ตอบทันทีว่ารับรายการไหม ผลจริงมาทาง webhook */
    pay(args: {
        destRef: string;
        type: string;
        company: string;
        amount: string;
        ref1: string;
    }): Promise<{
        code: string | undefined;
        decision: PayDecision;
        transactionId: string | null;
        message: string;
    }>;
    /** ถามผลรายการด้วย transaction_id → null = ยังไม่มีผล */
    output(transactionId: string): Promise<{
        destRef: string;
        transactionId: string;
        status: "failed" | "succeeded" | null;
        sms: string;
        operatorRef: string;
    } | null>;
    /** รายชื่อเกมทั้งหมด (ข้อมูลสาธารณะ) — เก็บไว้ 10 นาที */
    catalog(): Promise<WepayGame[]>;
};
/** ใช้ในเทสต์ */
export declare function clearWepayCatalogCache(): void;
export declare function parseResult(form: URLSearchParams): {
    destRef: string;
    transactionId: string;
    status: "failed" | "succeeded" | null;
    sms: string;
    operatorRef: string;
};
export type WepayGame = {
    company_id: string;
    name: string;
    servers: {
        value: string;
        name: string;
    }[];
    uid_pattern: string | null;
    packages: {
        price: number;
        label: string;
        available: boolean;
    }[];
};
/** คำอธิบายแพ็กเกจจาก wePAY เป็น HTML → ตัดแท็กเหลือข้อความสั้น */
export declare function plainText(html: string | null | undefined): string;
/**
 * แปลง regex แบบ PHP ของ wePAY ("/^\d{5,20}$/i") เป็น RegExp ของ JS
 * แปลงไม่ได้ = null (ไม่ตรวจที่เรา ให้ wePAY ตรวจเอง) — ไม่ทำให้ขายไม่ได้
 */
export declare function uidRegex(pattern: string | null | undefined): RegExp | null;
/** UID + เซิร์ฟเวอร์ → ค่า pay_to_ref1 ที่ wePAY ต้องการ ("UID เซิร์ฟเวอร์" คั่นด้วยช่องว่าง) */
export declare function ref1Of(uid: string, server: string | null | undefined): string;
/** เกมนี้ต้องกรอกเซิร์ฟเวอร์/โซนไหม (มีรายชื่อ หรือรูปแบบ UID มีช่องว่าง) */
export declare function needsServer(game: Pick<WepayGame, 'servers' | 'uid_pattern'>): boolean;
