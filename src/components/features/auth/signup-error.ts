/**
 * ข้อความเมื่อสมัคร/ขอลิงก์อีเมลไม่สำเร็จ — รับ code จาก API (users/auth-email.ts) ผ่าน ActionResult
 * แสดงวิธีแก้ตามรหัส โดยไม่เผยข้อความภายในหรือบอกว่าอีเมลใดมีบัญชีแล้ว
 */
export function signupErrorMessage({ code, message }: { code: string; message?: string }) {
    switch (code) {
        case "rate_limited":
            return "มีคำขอจากอุปกรณ์นี้หรืออีเมลนี้ถี่เกินไป กรุณารอประมาณ 10 นาทีแล้วลองใหม่";
        case "username_taken":
            return "ชื่อผู้ใช้นี้มีคนใช้แล้ว กรุณาเลือกชื่ออื่น";
        case "email_address_invalid":
            return "ระบบไม่รับอีเมลนี้ กรุณาตรวจสอบการสะกดหรือใช้อีเมลอื่น";
        case "weak_password":
            return "รหัสผ่านคาดเดาง่ายเกินไป กรุณาตั้งรหัสผ่านใหม่ที่ยาวและซับซ้อนขึ้น";
        case "email_unavailable":
            return "ร้านยังตั้งค่าระบบส่งอีเมลไม่เสร็จ กรุณาติดต่อร้าน";
        case "email_send_failed":
            return "ส่งอีเมลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง หากยังไม่ได้ให้ติดต่อร้าน";
        case "validation_failed":
            return message ?? "กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง";
        case "network_error":
            return "เชื่อมต่อระบบสมัครสมาชิกไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่";
    }
    return "สมัครไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง หากยังสมัครไม่ได้ให้ติดต่อร้าน";
}
