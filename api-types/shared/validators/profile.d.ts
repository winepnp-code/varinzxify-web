import { z } from 'zod';
/**
 * ข้อมูลส่วนตัวลูกค้า — ใช้ทั้งฟอร์มหน้าเว็บ (ตรวจก่อนส่ง) และ API (ตรวจจริง)
 * API: varinzxify-api/src/modules/users/ (user.service.ts / member.service.ts)
 * แก้ไฟล์นี้แล้วคัดลอกไป varinzxify-client/src/lib/validators/profile.ts
 */
/** ชื่อที่ห้ามใช้เป็นชื่อผู้ใช้ — ต้องตรงกับ username_ok() ใน migration 20261230000000_profile_v2.sql */
export declare const RESERVED_USERNAMES: string[];
/** ชื่อผู้ใช้: a-z 0-9 _ ยาว 4–20 ตัว (ตั้งครั้งเดียว ลูกค้าเปลี่ยนเองไม่ได้) */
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
/** ข้อความภาษาไทยของแต่ละช่อง (ใช้แสดงประวัติการแก้ไข) */
export declare const PROFILE_FIELD_LABEL: Record<string, string>;
export declare const GENDER_LABEL: Record<string, string>;
