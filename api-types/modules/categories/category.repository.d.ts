import type { AdminCategory, CategoryWithCount } from './types/category.type';
export declare const categoryRepository: {
    /** หน้าร้าน: เฉพาะหมวดที่แสดง + นับเฉพาะสินค้าที่ขายอยู่ */
    listActive(): Promise<CategoryWithCount[]>;
    /** หลังบ้าน: ทุกหมวดรวมที่ซ่อน + นับสินค้าทุกสถานะ (หมวดที่มีสินค้า = รับหมวดย่อยไม่ได้) */
    listAll(): Promise<AdminCategory[]>;
    upsert(input: Record<string, unknown>, id?: string): Promise<{
        id: string;
    }>;
    /** ย้ายหมวด → move_category() ตรวจวน/ลึกเกิน/ปลายทางมีสินค้า */
    move(id: string, parent: string | null): Promise<void>;
    reorder(ids: string[], featured: boolean): Promise<void>;
    setFlags(id: string, flags: {
        featured?: boolean;
        discount_percent?: number;
    }): Promise<void>;
};
