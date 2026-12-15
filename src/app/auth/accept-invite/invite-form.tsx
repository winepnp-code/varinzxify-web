"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ResetPasswordForm } from "@/components/features/auth/password-forms";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/label";
import { getBrowserClient } from "@/lib/supabase/client";

// ลิงก์จาก Supabase ส่ง session ใน fragment ส่วนลิงก์ของร้านตรวจ OTP ที่ /auth/confirm หรือใช้ #invite
// อ่าน fragment ก่อนสร้าง browser client และไม่เก็บ token ใน state หรือส่งเข้า server action
export default function EmailPasswordLink({ verified, kind }: { verified: boolean; kind: "invite" | "recovery" }) {
    const [account, setAccount] = useState<{ id: string; email: string; invited: boolean } | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const invite = kind === "invite";
    const expired = invite
        ? "คำเชิญหมดอายุหรือใช้ไปแล้ว เปิดอีเมลฉบับล่าสุด หรือขอลิงก์ตั้งรหัสผ่านใหม่"
        : "ลิงก์ตั้งรหัสผ่านหมดอายุหรือใช้ไปแล้ว กรุณาขอลิงก์ใหม่";

    useEffect(() => {
        function inspectLink() {
            const params = new URLSearchParams(window.location.hash.slice(1));
            setAccount(null);
            if (params.has("error") || params.has("error_code")) {
                history.replaceState(history.state, "", window.location.pathname);
                setError(expired);
            } else if (!verified && !params.has("invite") && !params.has("access_token")) {
                setError("หน้านี้ต้องเปิดจากลิงก์ในอีเมลฉบับล่าสุด หากลิงก์ไม่ครบ ให้เปิดจากกล่องจดหมายอีกครั้ง");
            } else {
                setError("");
            }
        }
        inspectLink();
        window.addEventListener("hashchange", inspectLink);
        return () => window.removeEventListener("hashchange", inspectLink);
    }, [verified, expired]);

    async function accept() {
        setBusy(true);
        const params = new URLSearchParams(window.location.hash.slice(1));
        history.replaceState(history.state, "", window.location.pathname);
        try {
            const hash = params.get("invite");
            const access_token = params.get("access_token");
            const refresh_token = params.get("refresh_token");
            const auth = getBrowserClient().auth;
            const result =
                invite && hash
                    ? await auth.verifyOtp({ token_hash: hash, type: "invite" })
                    : params.get("type") === kind && access_token && refresh_token
                      ? await auth.setSession({ access_token, refresh_token })
                      : verified && !params.size
                        ? await auth.getUser()
                        : null;
            const user = result?.data.user;
            if (!user?.email || result?.error || (invite && !user.invited_at)) throw new Error();
            if (user.factors?.some((f) => f.factor_type === "totp" && f.status === "verified")) {
                const { data } = await auth.mfa.getAuthenticatorAssuranceLevel();
                if (data?.currentLevel !== "aal2") {
                    window.location.replace("/login?mfa=1&next=" + encodeURIComponent("/reset-password?verified=1"));
                    return;
                }
            }
            setAccount({ id: user.id, email: user.email, invited: invite || !!user.invited_at });
        } catch {
            setError(expired);
        } finally {
            setBusy(false);
        }
    }
    if (account) return <ResetPasswordForm account={account} />;
    return (
        <div className="space-y-4">
            <h1 className="text-2xl">{invite ? "ตั้งค่าบัญชีเจ้าของร้าน" : "ตั้งรหัสผ่านใหม่"}</h1>
            <p>
                {invite
                    ? "กดรับคำเชิญเพื่อตั้งรหัสผ่าน จากนั้นสแกน QR ด้วยแอป Authenticator แล้วยืนยันรหัส 6 หลักเพื่อเข้าหลังบ้าน"
                    : "ยืนยันลิงก์จากอีเมลเพื่อกำหนดรหัสผ่านใหม่ให้บัญชีของคุณ"}
            </p>
            {error ? (
                <>
                    <FieldError>{error}</FieldError>
                    <Button asChild className="w-full">
                        <Link href="/forgot-password">ขอลิงก์ตั้งรหัสผ่านใหม่</Link>
                    </Button>
                    <Link className="block text-center text-sm text-primary underline" href="/login">
                        ตั้งรหัสผ่านแล้ว เข้าสู่ระบบ
                    </Link>
                </>
            ) : (
                <Button onClick={accept} loading={busy} className="w-full">
                    {invite ? "รับคำเชิญเจ้าของร้าน" : "ยืนยันลิงก์และตั้งรหัสผ่าน"}
                </Button>
            )}
        </div>
    );
}
