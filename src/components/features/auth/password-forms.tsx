"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { SuccessState } from "@/components/ui/states";
import { getBrowserClient } from "@/lib/supabase/client";

import { PasswordStrength, passwordRule } from "./password-strength";
import { captchaError, useTurnstile } from "./turnstile";

export function ForgotPasswordForm() {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const captcha = useTurnstile("recover");
    if (sent) return <SuccessState title="ส่งลิงก์แล้ว" hint="ถ้าอีเมลนี้มีบัญชีอยู่ คุณจะได้รับลิงก์ตั้งรหัสผ่านใหม่ภายในไม่กี่นาที" />;
    return (
        <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
                e.preventDefault();
                if (busy || !captcha.ready) return;
                setError(null);
                setBusy(true);
                const { error } = await getBrowserClient().auth.resetPasswordForEmail(email, {
                    captchaToken: captcha.token,
                    redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
                });
                if (error?.code === "captcha_failed") {
                    captcha.reset();
                    setBusy(false);
                    return setError(captchaError);
                }
                setSent(true); // ตอบเหมือนกันทุกกรณี ไม่เปิดเผยว่ามีบัญชีหรือไม่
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

export function ResetPasswordForm() {
    const router = useRouter();
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    return (
        <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
                e.preventDefault();
                const check = passwordRule.safeParse(password);
                if (!check.success) return setError(check.error.issues[0]?.message ?? "รหัสผ่านไม่ปลอดภัย");
                const { error: err } = await getBrowserClient().auth.updateUser({ password });
                if (err) return setError("ลิงก์หมดอายุ กรุณาขอลิงก์ใหม่");
                router.replace("/account");
            }}
        >
            <h1 className="text-2xl">ตั้งรหัสผ่านใหม่</h1>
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
            <Button type="submit" size="lg">
                บันทึกรหัสผ่าน
            </Button>
        </form>
    );
}
