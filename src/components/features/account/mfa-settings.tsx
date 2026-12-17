"use client";

import { ShieldCheck } from "lucide-react";
import { acceptOwnerInvite } from "@/app/actions/account";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { getBrowserClient } from "@/lib/supabase/client";

/**
 * เปิด/ปิด Two-Factor Authentication (TOTP) ผ่าน Supabase Auth MFA
 * allowEnroll=false (สมาชิกที่ไม่ใช่ super admin): ไม่แสดงอะไรเลย ยกเว้นเคยเปิดไว้แล้ว จะแสดงปุ่มปิด 2FA
 */
export default function MfaSettings({
    ownerSetup = false,
    allowEnroll = true,
}: {
    ownerSetup?: boolean;
    allowEnroll?: boolean;
}) {
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [factorId, setFactorId] = useState<string | null>(null);
    const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null);
    const [code, setCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        getBrowserClient()
            .auth.mfa.listFactors()
            .then(({ data, error }) => {
                if (!mounted) return;
                if (error) setError("ตรวจสอบสถานะ 2FA ไม่สำเร็จ กรุณาโหลดหน้านี้ใหม่");
                setFactorId(data?.totp.find((f) => f.status === "verified")?.id ?? null);
            })
            .catch(() => {
                if (mounted) setError("ตรวจสอบสถานะ 2FA ไม่สำเร็จ กรุณาโหลดหน้านี้ใหม่");
            })
            .finally(() => {
                if (mounted) setLoading(false);
            });
        return () => {
            mounted = false;
        };
    }, []);

    async function perform(action: () => Promise<void>) {
        setBusy(true);
        setError(null);
        try {
            await action();
        } catch {
            setError("เชื่อมต่อระบบไม่ได้ กรุณาลองใหม่");
        } finally {
            setBusy(false);
        }
    }

    async function start() {
        setError(null);
        const { data, error: err } = await getBrowserClient().auth.mfa.enroll({
            factorType: "totp",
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
        setCode("");
        await finish();
    }

    async function finish() {
        const result = await acceptOwnerInvite();
        if (result.ok && result.data.accepted) {
            window.location.replace("/admin");
        } else if (ownerSetup) {
            if (!result.ok && result.code === "forbidden") {
                window.location.replace("/login?mfa=1&next=%2Fadmin");
                return;
            }
            setError(
                result.ok
                    ? "ยังเปิดสิทธิ์ไม่ได้ โปรดตรวจว่าตั้งรหัสผ่านแล้วและคำเชิญยังไม่หมดอายุ"
                    : "เปิด 2FA แล้ว แต่ยังตรวจสิทธิ์ไม่สำเร็จ กดลองเข้าหลังบ้านอีกครั้ง",
            );
        }
    }

    async function disable() {
        if (!factorId) return;
        const { error: err } = await getBrowserClient().auth.mfa.unenroll({ factorId });
        if (err) return setError("ต้องยืนยันตัวตน 2 ขั้นตอนก่อนปิด กรุณาเข้าสู่ระบบใหม่");
        setFactorId(null);
    }

    // ไม่ใช่ super admin และยังไม่ได้เปิด 2FA → ไม่ต้องตั้งค่า ซ่อนทั้งกล่อง
    if (!allowEnroll && !ownerSetup && !factorId && !enroll && (loading || !error)) return null;

    return (
        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 text-lg">
                <ShieldCheck className="size-5 text-success" aria-hidden="true" />
                ยืนยันตัวตน 2 ขั้นตอน (2FA)
            </h2>
            {loading ? (
                <p role="status">กำลังตรวจสอบ 2FA</p>
            ) : factorId ? (
                <>
                    <p className="text-sm text-success">เปิดใช้งานแล้ว</p>
                    {ownerSetup ? (
                        <Button loading={busy} onClick={() => perform(finish)}>
                            เข้าหลังบ้าน
                        </Button>
                    ) : (
                        <Button variant="outline" loading={busy} className="w-fit" onClick={() => perform(disable)}>
                            ปิด 2FA
                        </Button>
                    )}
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
                        ถ้าใช้โทรศัพท์เครื่องเดียว ให้เพิ่มบัญชีในแอปด้วยคีย์นี้ <code className="break-all">{enroll.secret}</code>
                    </p>
                    <Label htmlFor="mfa-code">รหัส 6 หลัก</Label>
                    <Input
                        id="mfa-code"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete="one-time-code"
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                        className="max-w-40"
                    />
                    <Button
                        className="w-fit"
                        loading={busy}
                        onClick={() => perform(verify)}
                        disabled={code.length !== 6}
                    >
                        ยืนยันและเปิดใช้งาน
                    </Button>
                </div>
            ) : (
                <>
                    <p className="text-sm text-muted-foreground">
                        {ownerSetup
                            ? "กดเปิดใช้ 2FA แล้วสแกน QR ด้วย Google Authenticator กรอกรหัส 6 หลักที่แอปแสดง เมื่อยืนยันสำเร็จระบบจะพาเข้าหลังบ้าน"
                            : "เพิ่มความปลอดภัยด้วยรหัสจากแอป Authenticator ทุกครั้งที่เข้าสู่ระบบ"}
                    </p>
                    <Button className="w-fit" loading={busy} onClick={() => perform(start)}>
                        เปิดใช้ 2FA
                    </Button>
                </>
            )}
            <FieldError>{error}</FieldError>
        </section>
    );
}
