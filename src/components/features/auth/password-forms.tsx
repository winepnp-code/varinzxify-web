"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { SuccessState } from "@/components/ui/states";
import { requestPasswordReset } from "@/app/actions/account";
import { getBrowserClient } from "@/lib/supabase/client";

import { PasswordStrength, passwordRule } from "./password-strength";
import { captchaError, useTurnstile } from "./turnstile";
import { signupErrorMessage } from "./signup-error";

/** ลืมรหัสผ่าน → server action requestPasswordReset → API POST /auth/password-reset (ส่งลิงก์ผ่านอีเมลของร้าน) */
export function ForgotPasswordForm({ linkExpired = false }: { linkExpired?: boolean }) {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(
        linkExpired ? "ลิงก์ตั้งรหัสผ่านหมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่" : null,
    );
    // Cloudflare Turnstile (turnstile.tsx) → API ตรวจ token ก่อนส่งลิงก์ (login-turnstile.ts)
    const captcha = useTurnstile("recover");
    if (sent) return <SuccessState title="ส่งลิงก์แล้ว" hint="หากมีบัญชีอยู่ ให้เปิดอีเมลฉบับล่าสุดเพื่อตั้งรหัสผ่านใหม่ หากไม่พบให้ตรวจโฟลเดอร์สแปม" />;
    return (
        <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
                e.preventDefault();
                if (busy || !captcha.ready) return;
                setError(null);
                setBusy(true);
                const res = await requestPasswordReset(email.trim(), captcha.token);
                setBusy(false);
                // API ตอบเหมือนกันทุกกรณี ไม่เปิดเผยว่ามีบัญชีหรือไม่ · ผิดพลาดจริง (ส่งถี่/ส่งไม่ได้/ยืนยันบอตไม่ผ่าน) แจ้งวิธีแก้
                if (!res.ok) {
                    captcha.reset();
                    return setError(res.code === "captcha_failed" ? captchaError : signupErrorMessage(res));
                }
                setSent(true);
            }}
        >
            <h1 className="text-2xl">ลืมรหัสผ่าน</h1>
            <Label htmlFor="email">อีเมลที่ใช้สมัคร</Label>
            <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />
            {captcha.field}
            <FieldError>{error}</FieldError>
            <Button type="submit" size="lg" loading={busy} disabled={!captcha.ready}>
                ส่งลิงก์ตั้งรหัสผ่านใหม่
            </Button>
        </form>
    );
}

export function ResetPasswordForm({ account }: { account: { id: string; email: string; invited: boolean } }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    return (
        <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
                e.preventDefault();
                const check = passwordRule.safeParse(password);
                if (!check.success) return setError(check.error.issues[0]?.message ?? "รหัสผ่านไม่ปลอดภัย");
                setBusy(true);
                setError(null);
                try {
                    const auth = getBrowserClient().auth;
                    const { data } = await auth.getUser();
                    if (data.user?.id !== account.id) return setError("บัญชีเปลี่ยนไป กรุณาเปิดลิงก์จากอีเมลอีกครั้ง");
                    const { error: err } = await auth.updateUser({ password });
                    if (err?.code === "same_password") return setError("กรุณาตั้งรหัสผ่านที่ต่างจากรหัสเดิม");
                    if (err?.code === "weak_password") return setError("กรุณาตั้งรหัสผ่านที่เดายากขึ้น");
                    if (err) return setError("ตั้งรหัสผ่านไม่สำเร็จ กรุณาขอลิงก์ใหม่");
                    router.replace(account.invited ? "/auth/owner-setup" : "/account");
                } catch {
                    setError("เชื่อมต่อระบบไม่ได้ กรุณาลองใหม่");
                } finally {
                    setBusy(false);
                }
            }}
        >
            <h1 className="text-2xl">ตั้งรหัสผ่านใหม่</h1>
            <p className="break-all text-sm text-muted-foreground">{account.email}</p>
            <Label htmlFor="password">รหัสผ่านใหม่</Label>
            <Input
                id="password"
                type="password"
                autoComplete="new-password"
                aria-describedby="reset-password-strength"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />
            <PasswordStrength id="reset-password-strength" value={password} />
            <FieldError>{error}</FieldError>
            <Button type="submit" size="lg" loading={busy}>
                บันทึกรหัสผ่าน
            </Button>
        </form>
    );
}
