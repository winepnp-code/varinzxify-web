"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { acceptOwnerInvite, loginWithUsername, mergeGuestCart } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import type { SocialProvider } from "@/lib/auth-providers";
import { getBrowserClient, setRememberLogin } from "@/lib/supabase/client";

import PasswordInput from "./password-input";
import { ResendConfirmation } from "./resend-confirmation";
import SocialAuthButtons from "./social-auth-buttons";
import { captchaError, useTurnstile } from "./turnstile";

export default function LoginForm({
    next,
    providers,
    defaultRemember,
    initialFactorId,
    oauthError = false,
    linkExpired = false,
}: {
    next: string;
    providers: SocialProvider[];
    defaultRemember: boolean;
    initialFactorId?: string;
    oauthError?: boolean;
    /** มาจาก /auth/confirm เมื่อลิงก์ยืนยันในอีเมลใช้ไม่ได้ */
    linkExpired?: boolean;
}) {
    const router = useRouter();
    // ช่องเดียว: มี @ = อีเมล, ไม่มี @ = ชื่อผู้ใช้
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(defaultRemember);
    const [otp, setOtp] = useState("");
    const [mfa, setMfa] = useState(initialFactorId ? { factorId: initialFactorId } : null);
    const [error, setError] = useState<string | null>(
        oauthError
            ? "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้งในเบราว์เซอร์เดิม"
            : linkExpired
              ? "ลิงก์ยืนยันหมดอายุหรือถูกใช้ไปแล้ว — เข้าสู่ระบบด้วยอีเมลเพื่อขอลิงก์ใหม่"
              : null,
    );
    const [busy, setBusy] = useState(false);
    const captcha = useTurnstile("login");
    // อีเมลที่ยังไม่ยืนยัน → แสดงปุ่มส่งอีเมลยืนยันอีกครั้ง (resend-confirmation.tsx)
    const [unconfirmed, setUnconfirmed] = useState<string | null>(null);

    async function finish() {
        await mergeGuestCart();
        router.replace(next);
        router.refresh();
    }

    async function signIn(e: FormEvent) {
        e.preventDefault();
        if (busy || !captcha.ready) return;
        setBusy(true);
        setError(null);
        setUnconfirmed(null);
        setRememberLogin(remember);
        const supabase = getBrowserClient();
        const id = identifier.trim();
        if (!id.includes("@")) {
            // ชื่อผู้ใช้ → server action → API POST /auth/login-username (อีเมลไม่ถูกส่งกลับมาหน้าเว็บ)
            const r = await loginWithUsername(id, password, captcha.token);
            if (!r.ok) {
                captcha.reset();
                setBusy(false);
                // ชื่อผิดรูปแบบก็ตอบข้อความกลางเหมือนรหัสผิด (ไม่บอกว่ามีชื่อนี้ไหม)
                return setError(r.code === "validation_failed" ? "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" : r.message);
            }
        } else {
            const { error: err } = await supabase.auth.signInWithPassword({
                email: id,
                password,
                options: { captchaToken: captcha.token },
            });
            if (err) {
                captcha.reset();
                setBusy(false);
                if (err.code === "captcha_failed") return setError(captchaError);
                if (
                    /fetch|network|failed to fetch|load failed|ssl|certificate/i.test(err.message)
                ) {
                    return setError("เชื่อมต่อระบบยืนยันตัวตนไม่สำเร็จ กรุณาลองใหม่ภายหลัง");
                }
                // ข้อความเดียวกันทุกกรณี — ไม่บอกว่าอีเมลมีอยู่จริงหรือไม่
                if (err.message.includes("Email not confirmed")) setUnconfirmed(id);
                return setError(
                    err.message.includes("Email not confirmed")
                        ? "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ"
                        : /banned/i.test(err.message)
                          ? "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อร้าน"
                          : "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
                );
            }
        }
        // ถ้าบัญชีเปิด 2FA ต้องยืนยันรหัส 6 หลักก่อน (AAL2)
        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
            const { data: factors } = await supabase.auth.mfa.listFactors();
            const totp = factors?.totp[0];
            if (totp) {
                setBusy(false);
                return setMfa({ factorId: totp.id });
            }
        }
        await finish();
    }

    async function verifyOtp(e: FormEvent) {
        e.preventDefault();
        if (!mfa) return;
        setBusy(true);
        const { error: err } = await getBrowserClient().auth.mfa.challengeAndVerify({
            factorId: mfa.factorId,
            code: otp.trim(),
        });
        if (err) {
            setBusy(false);
            return setError("รหัสยืนยันไม่ถูกต้อง");
        }
        await acceptOwnerInvite();
        await finish();
    }

    if (mfa) {
        return (
            <form onSubmit={verifyOtp} className="flex flex-col gap-4">
                <h1 className="text-2xl">ยืนยันตัวตน 2 ขั้นตอน</h1>
                <p className="text-sm text-muted-foreground">กรอกรหัส 6 หลักจากแอป Authenticator</p>
                <Input
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    aria-label="รหัสยืนยัน 6 หลัก"
                />
                <FieldError>{error}</FieldError>
                <Button type="submit" size="lg" loading={busy} disabled={otp.length !== 6}>
                    ยืนยัน
                </Button>
            </form>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-2xl">เข้าสู่ระบบ</h1>
            <form onSubmit={signIn} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <Label htmlFor="identifier">อีเมลหรือชื่อผู้ใช้</Label>
                    <Input
                        id="identifier"
                        type="text"
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        placeholder="name@example.com หรือชื่อผู้ใช้"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password">รหัสผ่าน</Label>
                        <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                            ลืมรหัสผ่าน?
                        </Link>
                    </div>
                    <PasswordInput
                        id="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                    <input
                        type="checkbox"
                        name="remember"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        disabled={busy}
                        className="size-4 shrink-0 accent-primary"
                    />
                    ให้ฉันอยู่ในระบบต่อบนอุปกรณ์นี้
                </label>
                {captcha.field}
                <FieldError>{error}</FieldError>
                {unconfirmed && <ResendConfirmation email={unconfirmed} />}
                <Button type="submit" size="lg" loading={busy} disabled={!captcha.ready}>
                    เข้าสู่ระบบ
                </Button>
            </form>
            <SocialAuthButtons providers={providers} next={next} remember={remember} disabled={busy} />
            <p className="text-center text-sm text-muted-foreground">
                ยังไม่มีบัญชี?{" "}
                <Link href="/register" className="text-primary hover:underline">
                    สมัครสมาชิก
                </Link>
            </p>
        </div>
    );
}
