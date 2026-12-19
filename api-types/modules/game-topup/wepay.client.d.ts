/** ตั้งค่าครบพอจะใช้จริงไหม (หลังบ้าน /admin/game-topup หรือ env) */
export declare function wepayConfigured(): Promise<boolean>;
/** URL สาธารณะของ API (wePAY ต้องเรียกเข้ามาได้ — localhost ใช้จริงไม่ได้) */
export declare function publicApiUrl(): string;
/** URL ที่ wePAY เรียกกลับมาแจ้งผล (มีรหัสลับใน query กันคนอื่นปลอมผล) */
export declare function wepayCallbackUrl(secret: string): string;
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
        /** จ่ายบิลเท่านั้น: เลขอ้างอิงที่ 2/3 (ว่าง = ไม่ส่ง) */
        ref2?: string | null;
        ref3?: string | null;
    }): Promise<{
        code: string | undefined;
        decision: PayDecision;
        transactionId: string | null;
        totalAmount: number | null;
        message: string;
    }>;
    /** ข้อมูลค่าย: ส่วนลด % + ยอดต่ำสุด/สูงสุด + ยอดที่กำหนด (เอกสาร wePAY หัวข้อ 2) */
    payeeInfo(type: string, company: string): Promise<{
        discount_percent: number;
        sof_min: number | null;
        sof_max: number | null;
        defined_amounts: number[] | null;
    }>;
    /** ถามผลรายการด้วย transaction_id → null = ยังไม่มีผล */
    output(transactionId: string): Promise<{
        destRef: string;
        transactionId: string;
        status: "failed" | "succeeded" | null;
        sms: string;
        operatorRef: string;
    } | null>;
    /**
     * รายชื่อเกม/ค่ายมือถือ/บัตรของประเภทนี้ (ข้อมูลสาธารณะ) — เก็บไว้ 10 นาที (ซิงก์ราคาจะล้างแคชเอง)
     * gtopup = เติมเกม · mtopup = เติมเงินมือถือ (+ *-AOP แพ็กเสริม) · cashcard = บัตรเงินสด/บัตรเกม
     */
    catalog(type?: CatalogType): Promise<WepayGame[]>;
};
export type CatalogType = 'gtopup' | 'mtopup' | 'cashcard' | 'billpay';
/**
 * บิลที่เปิดให้จ่าย (เจ้าของร้านเลือก 2026-12-20): ไฟฟ้า · ประปา · เน็ตบ้าน · มือถือรายเดือน · ทีวี · บัตรทางด่วน
 * ไม่เปิด: บัตรเครดิต/สินเชื่อ/ลีสซิ่ง/ประกัน/ภาษี/ตัวแทนเติมเงิน
 *   (ถ้ามีคนเติมกระเป๋าด้วยเงินโกงแล้วเอาไปจ่ายหนี้ตัวเอง ร้านรับเคราะห์)
 * ประปา (MWA/PWA) ตอนนี้ wePAY บังคับบาร์โค้ด → catalog กรองออกเอง จะโผล่เมื่อ wePAY เลิกบังคับ
 */
export declare const BILL_ALLOWED: Set<string>;
/** ชื่อช่องเลขอ้างอิงที่ 2/3 ที่ส่งให้ wePAY (เดาตามแบบ pay_to_ref1 — ถ้า wePAY แจ้งชื่ออื่น แก้ที่นี่ที่เดียว) */
export declare const BILL_REF_FIELDS: {
    readonly ref2: 'pay_to_ref2';
    readonly ref3: 'pay_to_ref3';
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
/** ข้อมูลบิล (เก็บใน game_topup_games.bill → place_order ใช้ตรวจยอด, หน้าร้านใช้สร้างช่องกรอก) */
export type BillMeta = {
    /** ช่องที่ต้องกรอก ตามลำดับ ref1, ref2, ref3 */
    refs: {
        key: 'ref1' | 'ref2' | 'ref3';
        name: string;
    }[];
    min: number;
    max: number;
    /** ค่าธรรมเนียมที่ wePAY เก็บต่อรายการ (บาท) */
    fee: number;
    info: string;
};
export type WepayGame = {
    type: CatalogType;
    company_id: string;
    name: string;
    /** เติมมือถือ: ยอดต่ำสุด/สูงสุดที่ค่ายรับ (บาท) */
    min_amount: number | null;
    max_amount: number | null;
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
    /** จ่ายบิลเท่านั้น (ประเภทอื่น = null) */
    bill: BillMeta | null;
};
/** คำอธิบายแพ็กเกจจาก wePAY เป็น HTML → ตัดแท็กเหลือข้อความสั้น */
export declare function plainText(html: string | null | undefined): string;
/** เบอร์มือถือไทย 10 หลัก (pay_to_ref1 ของ mtopup) */
export declare const PHONE_PATTERN = "/^0[0-9]{9}$/";
/**
 * แปลง regex แบบ PHP ของ wePAY ("/^\d{5,20}$/i") เป็น RegExp ของ JS
 * แปลงไม่ได้ = null (ไม่ตรวจที่เรา ให้ wePAY ตรวจเอง) — ไม่ทำให้ขายไม่ได้
 */
export declare function uidRegex(pattern: string | null | undefined): RegExp | null;
/** UID + เซิร์ฟเวอร์ → ค่า pay_to_ref1 ที่ wePAY ต้องการ ("UID เซิร์ฟเวอร์" คั่นด้วยช่องว่าง) */
export declare function ref1Of(uid: string, server: string | null | undefined): string;
/** เกมนี้ต้องกรอกเซิร์ฟเวอร์/โซนไหม (มีรายชื่อ หรือรูปแบบ UID มีช่องว่าง) */
export declare function needsServer(game: Pick<WepayGame, 'servers' | 'uid_pattern'>): boolean;
