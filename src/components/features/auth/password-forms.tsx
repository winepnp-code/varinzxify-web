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
import { signupErrorMessage } from "./signup-error";

/** ลืมรหัสผ่าน → server action requestPasswordReset → API POST /auth/password-reset (ส่งลิงก์ผ่านอีเมลของร้าน) */
export function ForgotPasswordForm({ linkExpired = false }: { linkExpired?: boolean }) {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(
        linkExpired ? "ลิงก์ตั้งรหัสผ่านหมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่" : null,
    );
    if (sent) return <SuccessState title="ส่งลิงก์แล้ว" hint="ถ้าอีเมลนี้มีบัญชีอยู่ คุณจะได้รับลิงก์ตั้งรหัสผ่านใหม่ภายในไม่กี่นาที" />;
    return (
        <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError(null);
                const res = await requestPasswordReset(email.trim());
                setBusy(false);
                // API ตอบเหมือนกันทุกกรณี ไม่เปิดเผยว่ามีบัญชีหรือไม่ · ผิดพลาดจริง (ส่งถี่/ส่งไม่ได้) แจ้งวิธีแก้
                if (!res.ok) return setError(signupErrorMessage(res));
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
            <FieldError>{error}</FieldError>
            <Button type="submit" size="lg" loading={busy}>
                ส่งลิงก์ตั้งรหัสผ่านใหม่
            </Button>
        </form>
    );
}

export function ResetPasswordForm({ invited = false }: { invited?: boolean }) {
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
                router.replace(invited ? "/account/settings?mfa=required" : "/account");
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
