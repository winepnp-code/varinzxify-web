import { type Actor } from '../../common/guards/actor.guard';
import type { FontDetail, FontHome, FontLicenseCheck, FontLicenseFiles, FontLicenseTier, FontUpgradeOption, MyFontLicense } from './types/font.type';
/**
 * ร้านขายฟอนต์ + ใบอนุญาต → อ่าน README.md ในโฟลเดอร์นี้
 * สินค้า/ตะกร้า/ชำระเงิน ใช้ระบบเดิมทั้งหมด (products.kind = 'font') ที่นี่ทำเฉพาะ:
 *   หน้าร้าน /fonts · ออกใบอนุญาตหลังจ่ายเงิน · คลังฟอนต์ (โหลดไฟล์/ใบรับรอง) · หน้าตรวจสอบสาธารณะ
 */
export declare const FONT_FILES_BUCKET = "font-files";
export declare const FONT_PREVIEW_BUCKET = "font-previews";
export declare const FONT_LICENSE_BUCKET = "font-licenses";
/** ผลแบบแถวเดียวที่ "ไม่มีแถว" เป็นคำตอบปกติ (unwrap จะโยน 404 เมื่อ data เป็น null) */
export declare function maybe<T>(res: {
    data: T | null;
    error: {
        message: string;
    } | null;
}): T | null;
/** ประเภทสิทธิ์ที่เปิดใช้ เรียงจากสิทธิ์แคบไปกว้าง */
export declare function activeTiers(): Promise<FontLicenseTier[]>;
type LicenseRow = {
    id: string;
    license_no: string;
    status: MyFontLicense['status'];
    tier_code: string;
    tier_snapshot: MyFontLicense['tier'] & {
        name: string;
    };
    holder_name: string | null;
    holder_locked_at: string | null;
    issued_at: string;
    order_id: string;
    user_id: string | null;
    email: string;
    download_count: number;
    revoke_reason: string | null;
    revoked_at: string | null;
    verify_token: string;
    pdf_path: string | null;
    product_id: string;
    bundle_id: string | null;
    upgraded_to: string | null;
    font: {
        id: string;
        slug: string;
        name: string;
    } | null;
    bundle: {
        slug: string;
        name: string;
    } | null;
};
export declare const verifyUrl: (token: string) => string;
export declare const fontService: {
    /** หน้า /fonts: เครือ แท็ก การ์ดฟอนต์ทั้งหมด และประเภทสิทธิ์ (ช่องทางปิด = 403) */
    home(): Promise<FontHome>;
    /** หน้า /fonts/[slug]: ข้อมูลสินค้า + ไฟล์ตัวอย่าง + ใบอนุญาตที่ขาย + ฟอนต์ในเครือ/ในชุด */
    detail(slug: string): Promise<FontDetail>;
    /** ออกใบอนุญาตหลังเงินเข้า (เรียกซ้ำได้) ← orders/order.fulfillment.ts afterOrderPaid · migration issue_font_licenses */
    issueForOrder(orderId: string): Promise<number>;
    /**
     * สร้างใบอนุญาต PDF ของออเดอร์ไว้ล่วงหน้า → ลูกค้ากดโหลดแล้วได้ไฟล์ทันที ทุกครั้งที่ซื้อ
     * ทำแบบ best effort: พังก็ข้าม (ensurePdf จะสร้างให้ตอนลูกค้ากดโหลดอยู่ดี)
     */
    preparePdfs(orderId: string): Promise<void>;
    /** คลังฟอนต์ /account/fonts · เก็บตกออเดอร์ที่จ่ายแล้วแต่ยังไม่ได้ออกใบ (เช่น webhook ล้มกลางทาง) */
    mine(actor: Actor | null): Promise<MyFontLicense[]>;
    /**
     * ประเภทสิทธิ์ที่อัปเกรดได้ของใบนี้ (สูงกว่าเดิม + ฟอนต์นี้มีแพ็กเกจขาย) พร้อมราคาส่วนต่าง
     * ← คลังฟอนต์ปุ่ม อัปเกรดสิทธิ์ → ใส่ตะกร้า POST /cart { variant_id, upgrade_license_id }
     */
    upgradeOptions(actor: Actor | null, id: string): Promise<FontUpgradeOption[]>;
    /** ตั้งชื่อบุคคล/บริษัทบนใบรับรอง ได้ครั้งเดียว (กันโอนสิทธิ์ให้คนอื่นด้วยการแก้ชื่อ) */
    setHolder(actor: Actor | null, id: string, body: unknown): Promise<{
        ok: boolean;
    }>;
    /** ลิงก์โหลดไฟล์ฟอนต์ 5 นาที (ใบที่ยังใช้ได้เท่านั้น) · นับจำนวนครั้งไว้ให้แอดมินดูการใช้งานผิดปกติ */
    download(actor: Actor | null, id: string): Promise<{
        url: string;
        filename: string;
        expires_in: number;
    }>;
    /** ใบรับรอง PDF (สร้างครั้งแรกแล้วเก็บไว้ใน bucket ส่วนตัว) → ลิงก์ 5 นาที */
    certificate(actor: Actor | null, id: string): Promise<{
        expires_in: number;
        url: string;
        filename: string;
    }>;
    /**
     * ไฟล์ฟอนต์ + ใบอนุญาต PDF ในครั้งเดียว ← ปุ่ม "ดาวน์โหลดฟอนต์ + ใบอนุญาต" (components/features/fonts/my-fonts.tsx)
     * เงื่อนไขเดียวกับ download() (เพิกถอน = 403 · อัปเกรดแล้ว = 422 · ยังไม่มีไฟล์ = 422) · นับดาวน์โหลด 1 ครั้ง
     */
    files(actor: Actor | null, id: string): Promise<FontLicenseFiles>;
    pdfLink(row: LicenseRow): Promise<{
        url: string;
        filename: string;
    }>;
    ensurePdf(row: LicenseRow): Promise<string>;
    /** หน้าตรวจสอบสาธารณะ: ด้วยรหัสใน QR หรือเลขใบอนุญาต (ไม่ส่งอีเมล/เลขออเดอร์ออกไป) */
    verify(input: {
        token?: string;
        no?: string;
    }): Promise<FontLicenseCheck>;
};
export {};
