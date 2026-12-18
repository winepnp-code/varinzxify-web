import type { Permission, RoleCode } from '../../shared/validators/access';
export type { Permission, RoleCode };
/** ผู้เรียกใช้งานที่ยืนยันตัวตนแล้ว — ทุก service รับค่านี้แทนการเชื่อข้อมูลจากหน้าเว็บ */
export interface Actor {
    userId: string;
    email: string | null;
    roles: RoleCode[];
    permissions: ReadonlySet<Permission>;
    /** super admin ที่ยังไม่ยืนยัน 2FA ในเซสชันนี้: สิทธิ์หลังบ้านถูกระงับจนกว่าจะยืนยัน (บทบาทอื่นไม่ต้องใช้ 2FA) */
    mfaRequired: boolean;
    aal?: 'aal1' | 'aal2' | null;
    invited?: boolean;
}
/**
 * ค่าเริ่มต้นบังคับ 2FA สำหรับ super admin (ใช้ใน loadActor ด้านล่าง)
 * ปิดได้ด้วย STAFF_REQUIRE_MFA=false เฉพาะตอนพัฒนา หรือเมื่อใช้ Supabase จำลอง (e2e production build: playwright.flow.config.ts)
 * เพราะตัวจำลอง (database/local/gotrue.ts) ไม่รองรับ 2FA · Supabase จริงบน production บังคับเสมอ
 */
export declare const staffMfa: () => boolean;
export declare function loadActor(userId: string, email: string | null, aal?: 'aal1' | 'aal2' | null): Promise<Actor>;
/** ยืนยัน JWT ของ Supabase จาก header Authorization: Bearer <access_token> */
export declare function actorFromRequest(request: Request): Promise<Actor | null>;
export declare function requireActor(actor: Actor | null): Actor;
/** ตรวจสิทธิ์ที่ backend ทุกครั้ง — ไม่พึ่งการซ่อนเมนูหน้าเว็บ */
export declare function requirePermission(actor: Actor | null, permission: Permission): Actor;
