import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const reviewInput: z.ZodObject<{
    order_item_id: z.ZodUUID;
    rating: z.ZodNumber;
    body: z.ZodOptional<z.ZodString>;
    image_paths: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export declare const reviewService: {
    /** รีวิวสาธารณะ (เผยแพร่แล้วเท่านั้น) — ทุกรีวิวมาจากการซื้อจริง (Verified Purchase) */
    listPublished(productId?: string, limit?: number): Promise<{
        body: any;
        created_at: any;
        id: any;
        images: {
            storage_path: any;
        }[];
        pinned: any;
        product: {
            name: any;
            slug: any;
        }[];
        rating: any;
        replied_at: any;
        reply: any;
    }[]>;
    /** รีวิวของผู้ใช้ปัจจุบัน (ทุกสถานะ) */
    listMine(actor: Actor | null): Promise<{
        id: string;
        rating: number;
        body: string | null;
        status: string;
        created_at: string;
        product: {
            name: string;
        } | null;
    }[]>;
    /** ส่งรีวิว → รอตรวจ (Moderation) ดาวรีวิวให้หลังอนุมัติ ไม่ขึ้นกับคะแนนที่ให้ */
    submit(actor: Actor | null, input: unknown): Promise<{
        id: string;
    }>;
    /** แสดง/ซ่อนรีวิวที่ตรวจแล้ว (ไม่ให้ดาวซ้ำ — ดาวให้ครั้งเดียวตอนอนุมัติครั้งแรก) */
    setVisibility(actor: Actor | null, reviewId: string, status: 'published' | 'rejected'): Promise<{
        id: string;
        status: string;
    }>;
    /** ร้านตอบกลับรีวิว (ว่าง = ลบคำตอบ) */
    reply(actor: Actor | null, reviewId: string, input: unknown): Promise<{
        id: string;
        reply: string | null;
        replied_at: string | null;
    }>;
    /** ปักหมุดรีวิวที่เผยแพร่แล้วให้แสดงก่อน */
    pin(actor: Actor | null, reviewId: string, pinned: boolean): Promise<{
        id: string;
        pinned: boolean;
    }>;
    moderate(actor: Actor | null, reviewId: string, decision: 'published' | 'rejected'): Promise<{
        ok: boolean;
    }>;
};
