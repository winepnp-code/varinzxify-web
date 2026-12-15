"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { getBrowserClient } from "@/lib/supabase/client";

/** รอก่อนกดส่งซ้ำ (Supabase จำกัดการส่งอีเมลยืนยันต่ออีเมลไว้แล้ว ปุ่มนี้กันกดรัว) */
const COOLDOWN_SECONDS = 60;

/**
 * ปุ่ม "ส่งอีเมลยืนยันอีกครั้ง" — ใช้ที่หน้าสมัครหลังส่งลิงก์ (register-form.tsx)
 * และหน้าเข้าสู่ระบบเมื่อขึ้นว่ายังไม่ยืนยันอีเมล (login-form.tsx)
 * เรียก Supabase Auth resend({ type: "signup" }) ตรง ไม่ผ่าน API ของร้าน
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
        const { error } = await getBrowserClient().auth.resend({
            type: "signup",
            email,
            options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/account` },
        });
        setBusy(false);
        setWait(COOLDOWN_SECONDS);
        if (error && /rate|too many|seconds/i.test(error.message))
            return toast.warning("ส่งถี่เกินไป", { description: "กรุณารอสักครู่แล้วลองใหม่" });
        if (error) return toast.error("ส่งอีเมลไม่สำเร็จ", { description: "กรุณาลองใหม่ภายหลัง หรือติดต่อร้าน" });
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
