"use client";

import { useState } from "react";
import { ResetPasswordForm } from "@/components/features/auth/password-forms";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/label";
import { getBrowserClient } from "@/lib/supabase/client";

// รับลิงก์จากอีเมลร้านหรือ Supabase เมื่อผู้ใช้กดยืนยันเองเท่านั้น
export default function InviteForm({ verified }: { verified: boolean }) {
    const [ready, setReady] = useState(verified);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    async function accept() {
        setBusy(true);
        const params = new URLSearchParams(window.location.hash.slice(1));
        history.replaceState(null, "", window.location.pathname);
        try {
            const auth = getBrowserClient().auth;
            const hash = params.get("invite");
            const access_token = params.get("access_token");
            const refresh_token = params.get("refresh_token");
            const result = hash
                ? await auth.verifyOtp({ token_hash: hash, type: "invite" })
                : params.get("type") === "invite" && access_token && refresh_token
                  ? await auth.setSession({ access_token, refresh_token })
                  : null;
            if (!result?.data.session || result.error) throw new Error();
            setReady(true);
        } catch {
            setError("คำเชิญหมดอายุหรือใช้ไปแล้ว กรุณาขอคำเชิญใหม่");
        } finally {
            setBusy(false);
        }
    }
    return (
        <>
            <p>ตั้งรหัสผ่านของคุณ จากนั้นเปิดการยืนยัน 2 ขั้นตอนด้วยแอป Authenticator เพื่อใช้งานหลังบ้าน</p>
            {ready ? (
                <ResetPasswordForm invited />
            ) : (
                <Button onClick={accept} loading={busy} disabled={!!error} className="w-full">
                    รับคำเชิญเจ้าของร้าน
                </Button>
            )}
            <FieldError>{error}</FieldError>
        </>
    );
}
