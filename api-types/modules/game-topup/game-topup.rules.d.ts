import { type PricingRule } from './topup-pricing';
import { type BillMeta } from './wepay.client';
export type WepaySku = {
    type: string;
    company: string;
    amount: string;
};
export declare function parseWepaySku(sku: string | null | undefined): WepaySku | null;
export declare function wepaySku(company: string, price: number, type?: string): string;
/** ชนิดสินค้า / คำนำหน้า slug ของแต่ละประเภท wePAY */
export declare const TYPE_META: {
    readonly gtopup: {
        readonly kind: 'game';
        readonly slug: 'topup';
        readonly label: 'เติมเกม';
        readonly code: 'wp';
    };
    readonly mtopup: {
        readonly kind: 'mobile';
        readonly slug: 'topup-mobile';
        readonly label: 'เติมเงินมือถือ';
        readonly code: 'wpm';
    };
    readonly cashcard: {
        readonly kind: 'card';
        readonly slug: 'card';
        readonly label: 'บัตร';
        readonly code: 'wpc';
    };
    readonly billpay: {
        readonly kind: 'bill';
        readonly slug: 'bill';
        readonly label: 'จ่ายบิล';
        readonly code: 'wpb';
    };
};
/** ค่า pay_to_ref1 ตามประเภท: เกม = "UID เซิร์ฟเวอร์" · มือถือ = เบอร์ · บัตร = 0000000000 (เอกสาร wePAY) · บิล = เลขอ้างอิงที่ 1 */
export declare function payRef1(type: string, uid: string, server: string | null | undefined): string;
/** ราคาแพ็กเกจจ่ายบิล = ค่าบริการ (หน้าบัตร = ค่าธรรมเนียม wePAY ต่อรายการ) → ใช้ตอนนำเข้า + ซิงก์ */
export declare function billPackagePrice(feeBaht: number, rule: PricingRule): {
    sale_satang: number;
    cost_satang: number;
    profit_satang: number;
};
/**
 * ตรวจยอดบิล + เลขอ้างอิงตามข้อมูลบิลจาก wePAY ก่อนรับเงิน (place_order ตรวจยอดซ้ำอีกชั้น)
 * คืนค่าที่ทำความสะอาดแล้ว: ref1 (เก็บใน player_uid), ref2/ref3 (เก็บใน order_items.bill_refs)
 */
export declare function checkBillInput(bill: BillMeta, input: {
    amount_baht?: number;
    ref1?: string;
    ref2?: string;
    ref3?: string;
}): {
    amount_satang: number;
    ref1: string;
    ref2: string;
    ref3: string;
};
/** ข้อมูลบิลที่นำเข้าแล้วของผู้ให้บริการนี้ (null = ยังไม่นำเข้า) */
export declare function importedBill(company: string): Promise<BillMeta | null>;
/** 90 → "90" · 90.02 → "90.02" (ตรงกับที่ wePAY ใช้แยกแพ็กเกจ) */
export declare function priceText(price: number): string;
/** รหัส variant (a-z0-9_ ≤ 40) เช่น wp_rov_m_9000 (เกม) · wpm_12call_1000 (มือถือ) · wpc_tmn_5000 (บัตร) */
export declare function wepayVariantCode(company: string, price: number, type?: string): string;
export type GameTopupSettings = {
    enabled: boolean;
    markup_percent: number;
    review_after_minutes: number;
    low_balance_baht: number;
};
export declare function gameTopupSettings(): Promise<GameTopupSettings>;
/**
 * ขายเติมเกมจริงได้ไหม = แอดมินเปิด + ตั้งการเชื่อมต่อ wePAY แล้ว (หลังบ้านหรือ env)
 * เว็บเช่าที่ส่งงานไปร้านหลัก (modules/partner) ขายเติมเกมได้โดยไม่มี wePAY · มือถือ/บัตร/บิลยังต้องมี wePAY
 */
export declare function gameTopupLive(type?: string): Promise<boolean>;
/** ช่องทางเติมของเกม: wepay = ส่งอัตโนมัติ · seller = ทีมงานเติมผ่านเซลล์ที่ซื้อจาก Garena (สลับที่ /admin/game-topup) */
export type TopupRoute = 'wepay' | 'seller';
/** แพ็กเกจนี้ขายจริงได้ไหม: ช่องทางเซลล์ไม่ต้องพึ่งการเชื่อมต่อ wePAY ขอแค่แอดมินเปิดขาย */
export declare function topupLive(sku: string | null | undefined): Promise<boolean>;
/** แพ็กเกจโหมด provider นี้ขายได้ตอนนี้ไหม (wepay = ต้องเปิดจริง · อื่นๆ = โหมดทดสอบเท่านั้น) */
export declare function providerSellable(sku: string | null | undefined): Promise<boolean>;
/** ธงที่ส่งเข้า place_order ต่อรายการ (provider_live = ขายจริง · provider_test = คำสั่งซื้อทดสอบ) */
export declare function providerFlag(sku: string | null | undefined): Promise<{
    provider_live: boolean;
    provider_test?: undefined;
} | {
    provider_live?: undefined;
    provider_test: boolean;
} | {
    provider_live?: undefined;
    provider_test?: undefined;
}>;
/**
 * ตรวจ UID/เซิร์ฟเวอร์ตามรูปแบบที่ wePAY กำหนดก่อนรับเงิน (กรอกผิด = ไม่ต้องรอคืนเงิน)
 * ข้อมูลเกมมาจากตาราง game_topup_games (นำเข้าที่หลังบ้าน /admin/game-topup)
 */
export declare function assertPlayerRef(sku: string | null | undefined, uid: string | null | undefined, server: string | null | undefined): Promise<void>;
