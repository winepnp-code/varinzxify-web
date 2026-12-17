import type { ProductListQuery, ProductUpsert } from './dtos/product.dto';
import type { ProductDetail, ProductListItem } from './types/product.type';
export declare const productRepository: {
    /**
     * เวลาจบดีลจริงของแต่ละสินค้า { product_id: ends_at } ← โปรโมชันที่เปิดอยู่ (ทุกชนิด) ที่ผูกแพ็กเกจของสินค้านั้น
     *   (promotions → promotion_items → product_variants) · หลายโปรเลือกอันที่จบก่อน · ไม่มีวันจบ = ไม่อยู่ในผลลัพธ์
     *   ใช้นับถอยหลังบนการ์ดดีลหน้าแรก (client store-showcase.tsx → products/deal-timer.tsx)
     */
    dealEndsByProduct(productIds: string[]): Promise<Record<string, string>>;
    /** นับถึงเวลาจบ Flash Sale ที่เปิดอยู่และสิ้นสุดก่อนสุด */
    flashSaleEndsAt(): Promise<string | null>;
    list(query: ProductListQuery): Promise<{
        items: ProductListItem[];
        total: number;
    }>;
    /** ดึงการ์ดสินค้าตามรายการ id (เรียงตามลำดับที่ส่งมา) ← Section ของค้างสต๊อก (product.service.ts) */
    byIds(ids: string[]): Promise<ProductListItem[]>;
    getBySlug(slug: string): Promise<ProductDetail | null>;
    upsert(input: ProductUpsert, id?: string, syncPrices?: ReadonlyMap<string, number>): Promise<string>;
    archive(id: string): Promise<void>;
};
