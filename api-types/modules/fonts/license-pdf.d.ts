/**
 * ใบรับรองสิทธิ์การใช้งานฟอนต์ (A4 แนวนอน) ← font.service.ts certificate()
 * ฟอนต์ Sarabun (OFL, assets/fonts/) ฝังแบบ subset เหมือนใบเสร็จ (invoices/receipt-pdf.ts)
 * QR → หน้าตรวจสอบสาธารณะ /fonts/verify/<token> ให้ลูกค้าของลูกค้าเช็กได้ว่าซื้อถูกลิขสิทธิ์
 */
export type LicensePdfInput = {
    license_no: string;
    issued_at: string;
    holder_name: string;
    font_name: string;
    bundle_name: string | null;
    tier: {
        name: string;
        usage: string | null;
        conditions: string | null;
        devices: number | null;
    };
    store_name: string;
    verify_url: string;
};
export declare function buildLicensePdf(input: LicensePdfInput): Promise<Uint8Array>;
