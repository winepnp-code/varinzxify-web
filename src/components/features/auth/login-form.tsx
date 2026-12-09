"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { mergeGuestCart } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { googleSignInEnabled } from "@/lib/env";
import { getBrowserClient } from "@/lib/supabase/client";

import GoogleButton from "./google-button";

export default function LoginForm({ next }: { next: string }) {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");
    const [mfa, setMfa] = useState<{ factorId: string } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function finish() {
        await mergeGuestCart();
        router.replace(next);
        router.refresh();
    }

    async function signIn(e: FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const supabase = getBrowserClient();
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) {
            setBusy(false);
            // ข้อความเดียวกันทุกกรณี — ไม่บอกว่าอีเมลมีอยู่จริงหรือไม่
            return setError(
                err.message.includes("Email not confirmed")
                    ? "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ"
                    : /banned/i.test(err.message)
                      ? "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อร้าน"
                      : "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
            );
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
                <Button type="submit" size="lg" disabled={busy || otp.length !== 6}>
                    {busy && <Loader2 className="animate-spin" aria-hidden="true" />}ยืนยัน
                </Button>
            </form>
        );
    }

    return (
        <div className="flex flex-col gap-5">
            <h1 className="text-2xl">เข้าสู่ระบบ</h1>
            {/* Google ต้องใช้ Supabase จริง */}
            {googleSignInEnabled && (
                <>
                    <GoogleButton next={next} />
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="h-px flex-1 bg-border" />
                        หรือ
                        <span className="h-px flex-1 bg-border" />
                    </div>
                </>
            )}
            <form onSubmit={signIn} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <Label htmlFor="email">อีเมล</Label>
                    <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password">รหัสผ่าน</Label>
                        <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                            ลืมรหัสผ่าน?
                        </Link>
                    </div>
                    <Input
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>
                <FieldError>{error}</FieldError>
                <Button type="submit" size="lg" disabled={busy}>
                    {busy && <Loader2 className="animate-spin" aria-hidden="true" />}เข้าสู่ระบบ
                </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground">
                ยังไม่มีบัญชี?{" "}
                <Link href="/register" className="text-primary hover:underline">
                    สมัครสมาชิก
                </Link>
            </p>
        </div>
    );
}
