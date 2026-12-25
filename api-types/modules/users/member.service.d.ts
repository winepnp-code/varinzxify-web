import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const memberPassword: z.ZodObject<{
    password: z.ZodString;
}, z.core.$strip>;
export declare const memberBan: z.ZodObject<{
    reason: z.ZodString;
}, z.core.$strip>;
export declare const memberRole: z.ZodObject<{
    role: z.ZodEnum<{
        admin: "admin";
        customer: "customer";
        reseller: "reseller";
        secretary: "secretary";
    }>;
}, z.core.$strip>;
/** หลังบ้าน: แก้ข้อมูล เปลี่ยนรหัสผ่าน ระงับ/ปลดระงับบัญชีสมาชิก */
export declare const memberService: {
    /**
     * PATCH /admin/customers/:id — แอดมินแก้ได้ทุกช่อง รวมชื่อผู้ใช้และอีเมล + บันทึกประวัติ (source admin)
     * อีเมล: อัปเดต profiles ก่อน แล้วค่อยเปลี่ยนใน auth → trigger sync อีเมล (migration 20261230000000) เห็นค่าตรงกันจึงไม่บันทึกซ้ำ
     */
    update(actor: Actor | null, id: string, input: unknown): Promise<{
        avatar_path: any;
        birth_date: any;
        display_name: any;
        email: any;
        facebook_url: any;
        first_name: any;
        gender: any;
        id: any;
        last_name: any;
        line_id: any;
        phone: any;
        username: any;
    } | {
        id: string;
    }>;
    /** DELETE /admin/customers/:id/avatar — ลบรูปโปรไฟล์ที่ไม่เหมาะสม */
    removeAvatar(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
    /** GET /admin/customers/:id/history — ใครแก้อะไรในบัญชีนี้ */
    history(actor: Actor | null, id: string): Promise<{
        id: number;
        field: string;
        old_value: string | null;
        new_value: string | null;
        source: import("./profile-history").HistorySource;
        created_at: string;
        actor: {
            display_name: string | null;
            customer_code: string;
        } | null;
    }[]>;
    setPassword(actor: Actor | null, id: string, input: unknown): Promise<{
        ok: boolean;
    }>;
    ban(actor: Actor | null, id: string, input: unknown): Promise<null>;
    unban(actor: Actor | null, id: string): Promise<null>;
    /**
     * PUT /admin/customers/:id/role { role } — ตั้งตำแหน่งเดียวให้สมาชิก (แทนตำแหน่งเดิม)
     * ลูกค้า/ตัวแทน = สิทธิ์ customers.manage · เลขา/แอดมิน = ต้องมี staff.manage (Super Admin) เหมือนหน้า /admin/staff
     * ถอนของเก่าก่อนแล้วค่อยให้ของใหม่ → ถ้าล้มกลางทาง จะเหลือสิทธิ์น้อยกว่า ไม่ใช่มากกว่า
     */
    setRole(actor: Actor | null, id: string, input: unknown): Promise<{
        role: "admin" | "customer" | "reseller" | "secretary";
    }>;
    /**
     * DELETE /admin/customers/:id — แอดมินลบสมาชิก (ใช้ขั้นตอนเดียวกับลูกค้าลบเอง: user.service.ts eraseAccount)
     * ลบข้อมูลส่วนตัว + เข้าสู่ระบบไม่ได้ถาวร แต่คำสั่งซื้อ/ประวัติเงินยังอยู่ · บัญชีผู้ดูแลต้องถอนตำแหน่งก่อน
     */
    remove(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
    /**
     * ตั้ง/ยกเลิกตัวแทน (role reseller) → ใช้ราคาตัวแทน + โควตาของแอปพรีเมียม (migration 20261223000100_premium_phase3.sql)
     * เรียกจาก: POST /admin/customers/:id/reseller { reseller } (admin.controller.ts) · หน้าสมาชิกหลังบ้าน
     */
    setReseller(actor: Actor | null, id: string, input: unknown): Promise<{
        reseller: boolean;
    }>;
};
