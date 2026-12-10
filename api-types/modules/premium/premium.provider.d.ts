import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const connectorInput: z.ZodObject<{
    name: z.ZodString;
    endpoint_url: z.ZodURL;
    secret: z.ZodOptional<z.ZodString>;
    test_mode: z.ZodDefault<z.ZodBoolean>;
    active: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
/** คำขอที่ส่งไปผู้ให้บริการ + ลายเซ็น (แยกไว้ให้เทสต์ตรวจได้) */
export declare function signBody(body: string, secret: string): string;
export declare function allocateFromProvider(itemId: string, opts?: {
    fetch?: typeof fetch;
}): Promise<void>;
export declare const providerService: {
    /** GET /admin/premium/providers */
    list(actor: Actor | null): Promise<{
        id: string;
        name: string;
        endpoint_url: string;
        has_secret: boolean;
        test_mode: boolean;
        active: boolean;
        last_ok_at: string | null;
        last_error: string | null;
        created_at: string;
    }[]>;
    /** POST /admin/premium/providers · PUT /admin/premium/providers/:id */
    save(actor: Actor | null, input: unknown, id?: string): Promise<{
        id: string;
        name: string;
        endpoint_url: string;
        has_secret: boolean;
        test_mode: boolean;
        active: boolean;
        last_ok_at: string | null;
        last_error: string | null;
        created_at: string;
    }>;
    /** DELETE /admin/premium/providers/:id — ลบไม่ได้ถ้าผูกแพ็กเกจอยู่ */
    remove(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
};
