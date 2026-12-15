import { z } from 'zod';
/**
 * ข้อมูลส่วนตัวลูกค้า — ใช้ทั้งฟอร์มหน้าเว็บ (ตรวจก่อนส่ง) และ API (ตรวจจริง)
 * API: varinzxify-api/src/modules/users/ (user.service.ts / member.service.ts)
 * แก้ไฟล์นี้แล้วคัดลอกไป varinzxify-client/src/lib/validators/profile.ts
 */
/**
 * ชื่อผู้ใช้ (ตั้งตอนสมัคร ลูกค้าเปลี่ยนเองไม่ได้ · ใช้เข้าสู่ระบบแทนอีเมลได้)
 * ต้องตรงกับ username_ok() ใน migration 20261231000100_username_rules.sql
 */
/** คำสงวน — ห้ามใช้ทั้งชื่อตรงตัว */
export declare const RESERVED_USERNAMES: string[];
/** คำต้องห้ามแบบ "มีปนอยู่ในชื่อ" — กันชื่อปลอมเป็นร้าน/ทีมงาน เช่น varinz_admin, support01 */
export declare const BANNED_USERNAME_PARTS: string[];
/** กติกาชื่อผู้ใช้ทีละข้อ — หน้า register และ username setup ใช้กติกาชุดเดียวกัน */
export declare const USERNAME_RULES: {
    label: string;
    ok: (v: string) => boolean;
}[];
/** ชื่อผู้ใช้: ผ่านกติกาทุกข้อใน USERNAME_RULES (ข้อความ error = ข้อแรกที่ไม่ผ่าน) */
export declare const usernameRule: z.ZodString;
/** ช่องที่ลูกค้าแก้เองได้ (หน้าบัญชีของฉัน → PATCH /me/profile) — ส่งมาเฉพาะช่องที่แก้ก็ได้ */
export declare const profileSelfUpdate: z.ZodObject<{
    display_name: z.ZodOptional<z.ZodString>;
    first_name: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    last_name: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    phone: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    birth_date: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    gender: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        female: "female";
        male: "male";
        other: "other";
        unspecified: "unspecified";
    }>>>, z.ZodTransform<"female" | "male" | "other" | "unspecified" | null, "female" | "male" | "other" | "unspecified" | null | undefined>>>;
    line_id: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    facebook_url: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    marketing_consent: z.ZodOptional<z.ZodBoolean>;
    avatar_path: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
}, z.core.$strip>;
/** แอดมินแก้ได้ทุกช่อง รวมชื่อผู้ใช้และอีเมล (PATCH /admin/customers/:id) */
export declare const profileAdminUpdate: z.ZodObject<{
    display_name: z.ZodOptional<z.ZodString>;
    first_name: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    last_name: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    phone: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    birth_date: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    gender: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        female: "female";
        male: "male";
        other: "other";
        unspecified: "unspecified";
    }>>>, z.ZodTransform<"female" | "male" | "other" | "unspecified" | null, "female" | "male" | "other" | "unspecified" | null | undefined>>>;
    line_id: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    facebook_url: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    marketing_consent: z.ZodOptional<z.ZodBoolean>;
    avatar_path: z.ZodOptional<z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>>;
    username: z.ZodOptional<z.ZodUnion<[z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodPipe<z.ZodLiteral<"">, z.ZodTransform<null, "">>]>>;
    email: z.ZodOptional<z.ZodEmail>;
}, z.core.$strip>;
/** ตั้งชื่อผู้ใช้ครั้งแรก (POST /me/username) */
export declare const usernameSet: z.ZodObject<{
    username: z.ZodString;
}, z.core.$strip>;
/** กฎรหัสผ่านใหม่ — ตรงกับ passwordRule หน้าสมัคร (password-strength.tsx) */
export declare const newPasswordRule: z.ZodString;
/** ลูกค้าเปลี่ยนรหัสผ่านเอง (POST /me/password) ต้องใส่รหัสเดิม */
export declare const passwordChange: z.ZodObject<{
    current_password: z.ZodString;
    new_password: z.ZodString;
}, z.core.$strip>;
/** คำที่ต้องพิมพ์ยืนยันก่อนลบบัญชี (หน้าเว็บ account-delete.tsx และ API POST /me/delete ใช้ค่าเดียวกัน) */
export declare const DELETE_CONFIRM_WORD = "\u0E25\u0E1A\u0E1A\u0E31\u0E0D\u0E0A\u0E35";
/** ลบบัญชีของตัวเอง: พิมพ์คำยืนยัน + รหัสผ่าน (บัญชีที่สมัครด้วยโซเชียลอย่างเดียวไม่ต้องใส่) */
export declare const accountDelete: z.ZodObject<{
    confirm: z.ZodLiteral<"ลบบัญชี">;
    password: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** ข้อความภาษาไทยของแต่ละช่อง (ใช้แสดงประวัติการแก้ไข) */
export declare const PROFILE_FIELD_LABEL: Record<string, string>;
export declare const GENDER_LABEL: Record<string, string>;
