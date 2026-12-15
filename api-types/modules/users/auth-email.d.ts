/**
 * อีเมลบัญชีที่ API ส่งเอง: สมัครสมาชิก · ส่งอีเมลยืนยันซ้ำ · ลืมรหัสผ่าน
 * เดิมให้ Supabase ส่งเอง → ติดเพดานตัวส่งของ Supabase ("ระบบส่งอีเมลยืนยันถึงขีดจำกัด")
 * ตอนนี้: Supabase แค่ "สร้างลิงก์" (admin.generateLink ไม่ส่งอีเมล ไม่ติดเพดาน) → ส่งผ่าน Resend/SMTP ของร้าน (email.service.ts)
 * ลิงก์ชี้ไปหน้าเว็บ /auth/confirm (varinzxify-client/src/app/auth/confirm/route.ts) ซึ่งเรียก verifyOtp แล้วตั้ง session
 *
 * กันบอท/สแปม: จำกัดต่อ IP (bucket signup) และต่ออีเมลปลายทาง (bucket authEmail) ไม่มีเพดานรวมทั้งร้าน
 * ไม่บอกว่าอีเมลไหนมีบัญชี: resend / password-reset ตอบเหมือนกันทุกกรณี · สมัครซ้ำ = ส่งอีเมลแจ้ง "มีบัญชีแล้ว" ไปที่เจ้าของอีเมล
 */
/** ผลที่หน้าเว็บได้: dev_link มีเฉพาะโหมดพัฒนาบนเครื่อง (ไม่ส่งอีเมลจริง ให้กดลิงก์จากหน้าเว็บได้เลย) */
export interface AuthEmailResult {
    status: 'email_sent';
    dev_link?: string;
}
export declare const authEmailService: {
    /**
     * POST /auth/signup — สมัครสมาชิกด้วยอีเมล (หน้าเว็บ register-form.tsx → server action registerAccount)
     * ชื่อผู้ใช้ซ้ำ = 409 · อีเมลมีบัญชีแล้ว = ตอบเหมือนสำเร็จ แต่ส่งอีเมลแจ้งเจ้าของอีเมลแทน (ไม่เปิดเผยว่ามีบัญชี)
     */
    signup(input: unknown, ip: string): Promise<AuthEmailResult>;
    /**
     * POST /auth/resend — ส่งอีเมลยืนยันอีกครั้ง (resend-confirmation.tsx)
     * ใช้ลิงก์ magiclink: กดแล้ว Supabase ยืนยันอีเมลให้และเข้าสู่ระบบทันที
     * ไม่มีบัญชี/ยืนยันแล้ว/ถูกระงับ = ไม่ส่ง แต่ตอบเหมือนกัน
     */
    resend(input: unknown, ip: string): Promise<AuthEmailResult>;
    /**
     * POST /auth/password-reset — ลืมรหัสผ่าน (หน้า /forgot-password → password-forms.tsx)
     * ไม่มีบัญชี/ถูกระงับ = ไม่ส่ง แต่ตอบเหมือนกัน
     */
    passwordReset(input: unknown, ip: string): Promise<AuthEmailResult>;
};
