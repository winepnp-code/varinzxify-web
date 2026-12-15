"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";

import { signupErrorMessage } from "./signup-error";
import { resendConfirmation } from "@/app/actions/account";

/** รอก่อนกดส่งซ้ำ (API จำกัด 3 ฉบับ/10 นาทีต่ออีเมล ปุ่มนี้กันกดรัว) */
const COOLDOWN_SECONDS = 60;

/**
 * ปุ่ม "ส่งอีเมลยืนยันอีกครั้ง" — ใช้ที่หน้าสมัครหลังส่งลิงก์ (register-form.tsx)
 * และหน้าเข้าสู่ระบบเมื่อขึ้นว่ายังไม่ยืนยันอีเมล (login-form.tsx)
 * ส่งผ่าน API ของร้าน (users/auth-email.ts) ไม่ใช้ตัวส่งอีเมลของ Supabase ที่จำกัดต่อชั่วโมง
 * ตอบข้อความเดียวกันทุกกรณี ไม่บอกว่าอีเมลนี้มีบัญชีหรือไม่
 */
export function ResendConfirmation({ email }: { email: string }) {
    const [busy, setBusy] = useState(false);
    const [wait, setWait] = useState(0);

    // นับถอยหลังจนกดส่งได้อีกครั้ง
    useEffect(() => {
        if (wait <= 0) return;
        const t = setTimeout(() => setWait((s) => s - 1), 1000);
        return () => clearTimeout(t);
    }, [wait]);

    async function resend() {
        setBusy(true);
        // → server action resendConfirmation → API POST /auth/resend (ส่งผ่านอีเมลของร้าน)
        const res = await resendConfirmation(email);
        setBusy(false);
        setWait(COOLDOWN_SECONDS);
        if (!res.ok && res.code === "rate_limited")
            return toast.warning("ส่งถี่เกินไป", { description: "กรุณารอประมาณ 10 นาทีแล้วลองใหม่" });
        if (!res.ok) return toast.error("ส่งอีเมลไม่สำเร็จ", { description: signupErrorMessage(res) });
        toast.success("ส่งอีเมลยืนยันอีกครั้งแล้ว", {
            description: "ถ้าไม่เห็นในกล่องจดหมาย ให้ดูในโฟลเดอร์สแปมหรือโปรโมชัน",
        });
    }

    return (
        <Button type="button" variant="outline" size="sm" loading={busy} disabled={wait > 0} onClick={resend}>
            {wait > 0 ? `ส่งอีกครั้งได้ใน ${wait} วินาที` : "ส่งอีเมลยืนยันอีกครั้ง"}
        </Button>
    );
}
