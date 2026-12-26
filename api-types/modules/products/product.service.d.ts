import type { Actor } from '../../common/guards/actor.guard';
import { type ProductListQuery } from './dtos/product.dto';
export declare const productService: {
    list(input: Partial<Record<keyof ProductListQuery, unknown>>): Promise<{
        items: import(".").ProductListItem[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
    getBySlug(slug: string): Promise<import(".").ProductDetail>;
    /** สินค้าสำหรับ Section หน้าแรก */
    homeShelves(): Promise<{
        featured: import(".").ProductListItem[];
        bestSellers: import(".").ProductListItem[];
        newArrivals: import(".").ProductListItem[];
        specialOffers: import(".").ProductListItem[];
        flashSaleEndsAt: string | null;
        dealEndsAt: Record<string, string>;
        clearance: import(".").ProductListItem[];
    }>;
    upsert(actor: Actor | null, input: unknown, id?: string, syncPrices?: ReadonlyMap<string, number>): Promise<{
        id: string;
    }>;
    /** รายการสำหรับหน้าต่างจัดลำดับ · ไม่ส่งหมวด = สินค้าแนะนำหน้าแรก */
    orderList(actor: Actor | null, category?: string): Promise<{
        id: string;
        name: string;
        status: string;
        image_path: string | null;
    }[]>;
    reorder(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    /** กลับไปเรียงตามยอดขาย: ล้างลำดับที่จัดเองของกลุ่มเดียว */
    resetOrder(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    /** ปุ่ม «ลบ» ของตัวเลือก (product-editor.tsx) → deleted = ลบถาวร · hidden = มีประวัติ จึงปิดขายและซ่อน */
    removeVariant(actor: Actor | null, id: string): Promise<{
        result: "deleted" | "hidden";
    }>;
    restoreVariant(actor: Actor | null, id: string): Promise<{
        code: string;
    }>;
    archive(actor: Actor | null, id: string): Promise<void>;
};
