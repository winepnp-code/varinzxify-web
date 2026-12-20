import { type Actor } from '../../common/guards/actor.guard';
export declare const fontAdmin: {
    /** ข้อมูลฟอนต์ของสินค้า + ประเภทสิทธิ์ (ให้ปุ่ม "สร้างแพ็กเกจตามประเภทสิทธิ์") + ฟอนต์ที่เลือกใส่ชุดได้ */
    get(actor: Actor | null, productId: string): Promise<{
        preview_path: string | null;
        preview_thin_path: string | null;
        preview_bold_path: string | null;
        has_file: boolean;
        file_size: number | null;
        file_name: string | null;
        file_format: string;
        compatible_apps: string;
        tags: string[];
        sample_text: string | null;
        is_bundle: boolean;
        featured: boolean;
        bestseller: boolean;
        bundle_font_ids: string[];
        tiers: import(".").FontLicenseTier[];
        fonts: {
            id: string;
            name: string;
            status: string;
        }[];
    }>;
    save(actor: Actor | null, productId: string, body: unknown): Promise<{
        ok: boolean;
    }>;
    /** ขอลิงก์อัปโหลดตรงไป Storage (ไฟล์ไม่ผ่านเซิร์ฟเวอร์เว็บ) แล้วเรียก attach() เพื่อตรวจไฟล์และผูกกับสินค้า */
    uploadUrl(actor: Actor | null, productId: string, body: unknown): Promise<{
        path: string;
        token: string;
        content_type: string;
    }>;
    attach(actor: Actor | null, productId: string, body: unknown): Promise<{
        ok: boolean;
        released: number;
        preview: {
            before: number;
            after: number;
        } | null;
    }>;
    /** ลบไฟล์ตัวอย่างน้ำหนักหนึ่ง (เช่น ฟอนต์ไม่มีตัวหนา) → หน้าร้านซ่อนปุ่มนั้น */
    removePreview(actor: Actor | null, productId: string, body: unknown): Promise<{
        ok: boolean;
    }>;
    /** รายการใบอนุญาต (ค้นด้วยเลขใบ/อีเมล) ← /admin/fonts/licenses */
    licenses(actor: Actor | null, query: Record<string, string | undefined>): Promise<{
        items: {
            download_count: any;
            email: any;
            font: {
                name: any;
                slug: any;
            }[];
            holder_name: any;
            id: any;
            issued_at: any;
            license_no: any;
            order_id: any;
            revoke_reason: any;
            status: any;
            tier_code: any;
            tier_snapshot: any;
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    /** เพิกถอนใบ (เช่น ขอคืนเงิน/พบการแจกไฟล์) → ลูกค้าโหลดไม่ได้ และหน้าตรวจสอบขึ้นว่าถูกเพิกถอน */
    revoke(actor: Actor | null, id: string, body: unknown): Promise<{
        ok: boolean;
    }>;
};
