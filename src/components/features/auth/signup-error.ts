import type { AuthError } from "@supabase/supabase-js";

/** แสดงวิธีแก้ตามรหัส โดยไม่เผยข้อความภายในหรือบอกว่าอีเมลใดมีบัญชีแล้ว */
export function signupErrorMessage({ code, status }: AuthError) {
    switch (code) {
        case "over_email_send_rate_limit":
            return "ระบบส่งอีเมลยืนยันถึงขีดจำกัดชั่วคราว กรุณารอแล้วลองใหม่ หากยังสมัครไม่ได้ให้ติดต่อร้าน";
        case "email_address_invalid":
            return "ระบบไม่รับอีเมลนี้ กรุณาตรวจสอบการสะกดหรือใช้อีเมลอื่น";
        case "email_address_not_authorized":
            return "ร้านยังส่งอีเมลยืนยันไปยังที่อยู่นี้ไม่ได้ กรุณาติดต่อร้าน";
        case "signup_disabled":
        case "email_provider_disabled":
            return "ขณะนี้ร้านปิดรับสมัครด้วยอีเมล กรุณาติดต่อร้าน";
        case "weak_password":
            return "รหัสผ่านคาดเดาง่ายเกินไป กรุณาตั้งรหัสผ่านใหม่ที่ยาวและซับซ้อนขึ้น";
    }
    if (status === 429) return "มีคำขอสมัครถี่เกินไป กรุณารอสักครู่แล้วลองใหม่";
    if (status === 0) return "เชื่อมต่อระบบสมัครสมาชิกไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่";
    if (status && status >= 500) return "ระบบสมัครสมาชิกขัดข้องชั่วคราว กรุณาลองใหม่ภายหลังหรือติดต่อร้าน";
    return "สมัครไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง หากยังสมัครไม่ได้ให้ติดต่อร้าน";
}
