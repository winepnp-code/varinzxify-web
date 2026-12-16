import { type Actor } from '../../common/guards/actor.guard';
export declare const categoryService: {
    /** หน้าร้าน: หมวดที่แสดงแบบแบน + ข้อมูลต้นไม้ (parent_id, children_count, effective_discount) */
    list: () => Promise<import(".").CategoryWithCount[]>;
    /** slug → slug ของหมวดนี้และหมวดย่อยทุกชั้น ← product.repository.ts (กรองสินค้าในหมวดรวม) */
    slugsWithin(slug: string): Promise<string[]>;
    upsert(actor: Actor | null, input: unknown, id?: string): Promise<{
        id: string;
    }>;
    adminList(actor: Actor | null): Promise<import(".").AdminCategory[]>;
    /** เพิ่มหมวด (ใส่ในหมวดแม่ได้เลย) ต่อท้ายกลุ่ม · ตรวจกติกาต้นไม้ที่ trigger ในฐานข้อมูล */
    create(actor: Actor | null, input: unknown): Promise<{
        id: string;
    }>;
    move(actor: Actor | null, id: string, input: unknown): Promise<{
        ok: boolean;
    }>;
    reorder(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    /** สลับ "หมวดแนะนำ" / ตั้งส่วนลดหมวด จากหน้าต้นไม้โดยไม่ต้องเปิดฟอร์มเต็ม */
    setFlags(actor: Actor | null, id: string, input: unknown): Promise<{
        ok: boolean;
    }>;
};
