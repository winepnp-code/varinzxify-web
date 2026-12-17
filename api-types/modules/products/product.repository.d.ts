import type { ProductListQuery, ProductUpsert } from './dtos/product.dto';
import type { ProductDetail, ProductListItem } from './types/product.type';
export declare const productRepository: {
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
