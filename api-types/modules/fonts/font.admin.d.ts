import { type Actor } from '../../common/guards/actor.guard';
import type { AdminFontList, AdminFontPrice } from './types/font.type';
export declare const fontAdmin: {
    /** หน้าสต๊อกฟอนต์: ทุกฟอนต์/ชุด ทุกสถานะ + พร้อมขายไหม ขาดอะไร (ฟอนต์มีไม่กี่ร้อยตัว คำนวณในหน่วยความจำได้) */
    list(actor: Actor | null, query: Record<string, string | undefined>): Promise<AdminFontList>;
    /** สร้างฟอนต์ใหม่ (ข้อมูล + ราคา) → คืน id ให้หน้าเว็บพาไปอัปไฟล์ต่อ */
    create(actor: Actor | null, body: unknown): Promise<{
        id: string;
        slug: string;
    }>;
    /** แก้ข้อมูล + ราคาตามสิทธิ์ของฟอนต์ */
    update(actor: Actor | null, productId: string, body: unknown): Promise<{
        id: string;
        slug: string;
    }>;
    /** ข้อมูลฟอนต์ของสินค้า + ราคาตามสิทธิ์ + ฟอนต์ที่เลือกใส่ชุดได้ + ใบอนุญาตล่าสุด ← หน้า /admin/fonts/[id] */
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
        custom_prices: boolean;
        featured: boolean;
        bestseller: boolean;
        bundle_font_ids: string[];
        tiers: import(".").FontLicenseTier[];
        fonts: {
            id: string;
            name: string;
            status: string;
            has_file: boolean;
        }[];
        product: {
            id: string;
            slug: string;
            name: string;
            status: 'draft' | 'active' | 'out_of_stock' | 'archived';
            category_id: string;
            short_description: string | null;
            description: string | null;
            sold_count: number;
            images: {
                id: string;
                storage_path: string;
                alt: string | null;
                sort: number;
            }[];
        };
        prices: AdminFontPrice[];
        licenses: {
            id: string;
            license_no: string;
            status: string;
            tier_code: string;
            email: string;
            issued_at: string;
            download_count: number;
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
