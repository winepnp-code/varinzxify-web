import { type Actor } from '../../common/guards/actor.guard';
/** ช่องข้อมูลบัญชีที่หน้าเว็บอ่านได้ (ของตัวเองเท่านั้น) */
export declare const PROFILE_COLUMNS = "id, customer_code, username, display_name, first_name, last_name, email, phone, birth_date, gender, line_id, facebook_url, avatar_path, stars, balance_satang, referral_code, marketing_consent, created_at, updated_at";
/** ข้อมูลบัญชีที่ GET /me/profile คืน (หน้าเว็บใช้ชนิดนี้ผ่าน api-types) */
export interface ProfileView {
    id: string;
    customer_code: string;
    username: string | null;
    display_name: string | null;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    birth_date: string | null;
    gender: 'male' | 'female' | 'other' | 'unspecified' | null;
    line_id: string | null;
    facebook_url: string | null;
    avatar_path: string | null;
    stars: number;
    balance_satang: number;
    referral_code: string;
    marketing_consent: boolean;
    created_at: string;
    updated_at: string;
    /** false = สมัครด้วย Google อย่างเดียว (ไม่มีรหัสผ่านให้เปลี่ยน) */
    has_password: boolean;
}
/** ลบรูปโปรไฟล์เก่า (ไม่สำเร็จไม่เป็นไร แค่บันทึก log) */
export declare function removeAvatar(path: string | null | undefined): Promise<void>;
/** ชื่อผู้ใช้นี้มีคนใช้แล้วหรือยัง (ไม่สนตัวพิมพ์) — ยกเว้นบัญชี exceptId */
export declare function usernameTaken(username: string, exceptId?: string): Promise<boolean>;
/** unique index ชนกันตอนบันทึกพร้อมกัน → ตอบ 409 แทน 500 */
export declare function usernameConflict(error: {
    code?: string;
    message?: string;
}): boolean;
/** ยอดซื้อที่ชำระแล้วต่อคน (เฉพาะคนในหน้านั้น) */
export declare function spentByUser(ids: string[]): Promise<Map<string, {
    total: number;
    count: number;
}>>;
export declare const isDeletedEmail: (email: string | null | undefined) => boolean;
/**
 * ตรวจว่าลบบัญชีนี้ได้ไหม: ต้องไม่มีเงินในกระเป๋า และไม่มีคำสั่งซื้อค้าง → คืน path รูปโปรไฟล์ไว้ลบต่อ
 * เรียกจาก: deleteMe (ลูกค้าลบเอง) · member.service.ts remove (แอดมินลบ)
 */
export declare function assertClosable(id: string, byAdmin?: boolean): Promise<string | null>;
/** ลบข้อมูลส่วนตัว + ปิดการเข้าสู่ระบบถาวร (คำสั่งซื้อ/บัญชีการเงินยังอยู่) · ต้องผ่าน assertClosable ก่อน */
export declare function eraseAccount(id: string, avatarPath: string | null, by: {
    actorId: string;
    source: 'self' | 'admin';
    reason: string;
}): Promise<void>;
export declare const userService: {
    /** GET /me/profile — ข้อมูลบัญชีของตัวเอง + has_password (บัญชี Google ล้วนไม่มีรหัสผ่าน) */
    me(actor: Actor | null): Promise<ProfileView>;
    /** PATCH /me/profile — ลูกค้าแก้ข้อมูลเอง (ยกเว้นชื่อผู้ใช้/อีเมล) + บันทึกประวัติ */
    updateMe(actor: Actor | null, input: unknown): Promise<{
        id: string;
    } | null>;
    /** POST /me/username — ตั้งชื่อผู้ใช้ได้ครั้งเดียว (มีแล้ว = 409 username_locked) */
    setUsername(actor: Actor | null, input: unknown): Promise<{
        username: string;
    }>;
    /** GET /users/username-available — ใช้ตอนสมัคร (สาธารณะ จำกัดความถี่ต่อ IP) */
    usernameAvailable(params: Record<string, unknown>, ip: string): Promise<{
        available: boolean;
        reason: string;
        suggestions?: undefined;
    } | {
        available: boolean;
        reason: string | null;
        suggestions: string[];
    }>;
    /**
     * POST /auth/login (และ /auth/login-username เดิม) — เข้าสู่ระบบด้วยอีเมลหรือชื่อผู้ใช้
     * หน้าเว็บ login-form.tsx → server action loginWithPassword → ที่นี่ (เบราว์เซอร์ไม่ยิงรหัสผ่านตรงไป Supabase แล้ว)
     * - ชื่อผู้ใช้: หาอีเมลฝั่ง API เท่านั้น (ไม่ส่งอีเมลกลับไป กันคนเดาอีเมลจากชื่อ)
     * - ตรวจรหัสด้วย client แยกตัว (แบบ changePassword) แล้วคืน token ให้ server action ตั้ง session ผ่าน Supabase SSR
     * - ผิดทุกกรณีตอบข้อความเดียวกัน (ไม่บอกว่ามีบัญชีนี้ไหม)
     * - ด่านรหัสผิด: login-guard.ts (นับเฉพาะครั้งที่ผิด 5/บัญชี 20/IP ต่อ 15 นาที · ระหว่างล็อกตอบ 429 แม้รหัสถูก)
     */
    login(input: unknown, ip: string): Promise<{
        access_token: string;
        refresh_token: string;
    }>;
    /** ชื่อเดิม (endpoint /auth/login-username และ spec เก่า) — ใช้ด่านเดียวกับ login */
    loginWithUsername(input: unknown, ip: string): Promise<{
        access_token: string;
        refresh_token: string;
    }>;
    /** POST /me/avatar/upload — ออก signed upload URL ไปโฟลเดอร์ของตัวเองใน bucket avatars */
    createAvatarUpload(actor: Actor | null, input: unknown): Promise<{
        path: string;
        token: string;
        signed_url: string;
    }>;
    /**
     * POST /me/password — ลูกค้าเปลี่ยนรหัสผ่านเอง ต้องใส่รหัสเดิมให้ถูก
     * ตรวจรหัสเดิมด้วย client ตัวใหม่ที่ทิ้งหลังใช้ (ห้ามใช้ db() ตัวกลาง เพราะ session จะติดไปกับทุก query)
     */
    changePassword(actor: Actor | null, input: unknown, currentToken?: string | null): Promise<{
        ok: boolean;
    }>;
    /**
     * POST /me/delete — ลูกค้าลบบัญชีของตัวเอง (หน้าเว็บ account-delete.tsx → server action deleteAccount)
     * ลบแถวจริงไม่ได้ เพราะคำสั่งซื้อ/บัญชีการเงินอ้างถึงบัญชีนี้และต้องเก็บไว้ตามกฎหมาย
     * จึง "ลบข้อมูลส่วนตัว" แทน: เปลี่ยนอีเมลเป็นที่อยู่ปิดตาย · ล้างชื่อ/เบอร์/รูป/ข้อมูลภาษี · ระงับการเข้าสู่ระบบถาวร
     * ข้อห้าม: พนักงานลบเองไม่ได้ · มีเงินในกระเป๋า หรือคำสั่งซื้อที่ยังไม่เสร็จ = ให้จัดการก่อน
     */
    deleteMe(actor: Actor | null, input: unknown): Promise<{
        ok: boolean;
    }>;
    /** GET /me/profile/history — ประวัติการแก้ไขบัญชีของตัวเอง 20 รายการล่าสุด */
    myHistory(actor: Actor | null): Promise<{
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
    /** สินค้าที่ชอบของผู้ใช้ปัจจุบัน */
    favorites(actor: Actor | null): Promise<{
        product: {
            slug: string;
            name: string;
        } | null;
    }[]>;
    /** แอดมิน: รายชื่อสมาชิก + ยอดเงินคงเหลือ + ยอดซื้อสะสม (ค้นหาด้วยรหัส ชื่อ อีเมล เบอร์) */
    search(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: {
            id: string;
            roles: string[];
            total_spent_satang: number;
            order_count: number;
        }[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
    }>;
};
