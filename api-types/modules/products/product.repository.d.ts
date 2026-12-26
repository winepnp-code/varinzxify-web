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
    /** สินค้าในกลุ่มที่จะจัดลำดับ เรียงแบบเดียวกับที่หน้าร้านแสดง (categoryId = null → สินค้าแนะนำ) */
    orderList(categoryId: string | null): Promise<{
        id: string;
        name: string;
        status: string;
        image_path: string | null;
    }[]>;
    /** บันทึกลำดับทั้งกลุ่ม: หมวด → products.sort · สินค้าแนะนำ → store_settings (featured_order) */
    reorder(ids: string[], categoryId: string | null, userId: string): Promise<void>;
    /** ล้างลำดับที่จัดเอง → หน้าร้านเรียงตามยอดขาย (หมวด: sort = 0 ทั้งหมด · สินค้าแนะนำ: ลบ featured_order) */
    resetOrder(categoryId: string | null): Promise<void>;
    /** ตัวเลือก 1 ตัว + ข้อมูลที่ใช้ตัดสินว่าลบได้ไหม */
    variantForRemoval(id: string): Promise<{
        id: string;
        product_id: string;
        code: string;
        delivery_mode: string;
        product: {
            kind: string;
        } | null;
        managed: boolean;
        others: number;
    }>;
    /** ลบถาวรถ้าไม่มีอะไรอ้างถึง · มีประวัติ (ฐานข้อมูลไม่ยอมให้ลบ) = ปิดขายและซ่อน */
    removeVariant(v: {
        id: string;
        code: string;
    }): Promise<'deleted' | 'hidden'>;
    /** กู้คืน: กลับมาแบบปิดขาย ให้แอดมินตรวจก่อนเปิดเอง */
    restoreVariant(v: {
        id: string;
        code: string;
    }): Promise<string>;
    /** เปลี่ยน code + ปิดขายในคำสั่งเดียว · ยาวเกิน 40 หรือซ้ำในสินค้าเดียวกัน = เติมท้ายสุ่ม */
    renameVariant(id: string, code: string): Promise<string>;
    archive(id: string): Promise<void>;
};
