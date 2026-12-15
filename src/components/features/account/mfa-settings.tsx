"use client";

import { ShieldCheck } from "lucide-react";
import { acceptOwnerInvite } from "@/app/actions/account";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { getBrowserClient } from "@/lib/supabase/client";

/** เปิด/ปิด Two-Factor Authentication (TOTP) ผ่าน Supabase Auth MFA */
export default function MfaSettings() {
    const [factorId, setFactorId] = useState<string | null>(null);
    const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null);
    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getBrowserClient()
            .auth.mfa.listFactors()
            .then(({ data }) => setFactorId(data?.totp.find((f) => f.status === "verified")?.id ?? null));
    }, []);

    async function start() {
        setError(null);
        const { data, error: err } = await getBrowserClient().auth.mfa.enroll({
            factorType: "totp",
            friendlyName: "Authenticator",
        });
        if (err || !data) return setError("เริ่มตั้งค่าไม่สำเร็จ");
        setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    }

    async function verify() {
        if (!enroll) return;
        const { error: err } = await getBrowserClient().auth.mfa.challengeAndVerify({
            factorId: enroll.id,
            code: code.trim(),
        });
        if (err) return setError("รหัสไม่ถูกต้อง ลองใหม่อีกครั้ง");
        setFactorId(enroll.id);
        setEnroll(null);
        const result = await acceptOwnerInvite();
        if (result.ok && result.data.accepted) window.location.replace("/admin");
    }

    async function disable() {
        if (!factorId) return;
        const { error: err } = await getBrowserClient().auth.mfa.unenroll({ factorId });
        if (err) return setError("ต้องยืนยันตัวตน 2 ขั้นตอนก่อนปิด กรุณาเข้าสู่ระบบใหม่");
        setFactorId(null);
    }

    return (
        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 text-lg">
                <ShieldCheck className="size-5 text-success" aria-hidden="true" />
                ยืนยันตัวตน 2 ขั้นตอน (2FA)
            </h2>
            {factorId ? (
                <>
                    <p className="text-sm text-success">เปิดใช้งานแล้ว</p>
                    <Button variant="outline" className="w-fit" onClick={disable}>
                        ปิด 2FA
                    </Button>
                </>
            ) : enroll ? (
                <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">
                        สแกน QR ด้วย Google Authenticator หรือแอปที่รองรับ แล้วกรอกรหัส 6 หลัก
                    </p>
                    {/* qr_code เป็น data URI ของ SVG ที่ Supabase สร้างให้ */}
                    <img
                        src={enroll.qr}
                        alt="QR สำหรับตั้งค่า Authenticator"
                        width={180}
                        height={180}
                        className="rounded-lg bg-white p-2"
                    />
                    <p className="text-xs text-muted-foreground">
                        หรือกรอกรหัส: <code>{enroll.secret}</code>
                    </p>
                    <Label htmlFor="mfa-code">รหัส 6 หลัก</Label>
                    <Input
                        id="mfa-code"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete="one-time-code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className="max-w-40"
                    />
                    <Button className="w-fit" onClick={verify} disabled={code.length !== 6}>
                        ยืนยันและเปิดใช้งาน
                    </Button>
                </div>
            ) : (
                <>
                    <p className="text-sm text-muted-foreground">
                        เพิ่มความปลอดภัยด้วยรหัสจากแอป Authenticator ทุกครั้งที่เข้าสู่ระบบ
                    </p>
                    <Button className="w-fit" onClick={start}>
                        เปิดใช้ 2FA
                    </Button>
                </>
            )}
            <FieldError>{error}</FieldError>
        </section>
    );
}
