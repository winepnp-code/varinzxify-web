"use client";

import { KeyRound, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { changePassword } from "@/app/actions/account";
import { PasswordStrength } from "@/components/features/auth/password-strength";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { getBrowserClient } from "@/lib/supabase/client";
import { passwordChange } from "@/lib/validators/profile";

const card = "flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

/**
 * เปลี่ยนรหัสผ่านเอง: รหัสเดิม + รหัสใหม่ + ยืนยัน
 * → changePassword (app/actions/account.ts) → POST /me/password (API ตรวจรหัสเดิม + จำกัดความถี่ + บันทึกประวัติ)
 * บัญชีที่สมัครด้วย Google อย่างเดียว (hasPassword = false) ไม่มีรหัสให้เปลี่ยน
 */
export function PasswordChangeForm({ hasPassword }: { hasPassword: boolean }) {
    const [pending, start] = useTransition();
    const [next, setNext] = useState("");
    const [error, setError] = useState<string | null>(null);
    const formRef = useRef<HTMLFormElement>(null);

    if (!hasPassword)
        return (
            <section aria-labelledby="pw-title" className={card}>
                <h2 id="pw-title" className="flex items-center gap-2 text-lg">
                    <KeyRound aria-hidden="true" className="size-5 text-primary" /> รหัสผ่าน
                </h2>
                <p className="text-sm text-muted-foreground">
                    บัญชีนี้เข้าสู่ระบบด้วย Google — ไม่มีรหัสผ่านให้เปลี่ยน ถ้าต้องการตั้งรหัสผ่าน ใช้ “ลืมรหัสผ่าน” ที่หน้าเข้าสู่ระบบ
                </p>
            </section>
        );

    return (
        <form
            ref={formRef}
            aria-labelledby="pw-title"
            className={card}
            // onSubmit (ไม่ใช้ form action) — React 19 ล้างช่องทั้งหมดหลัง action ทำให้กรอกผิดแล้วต้องพิมพ์ใหม่หมด
            onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                start(async () => {
                    setError(null);
                    const input = {
                        current_password: String(fd.get("current_password") ?? ""),
                        new_password: String(fd.get("new_password") ?? ""),
                    };
                    if (input.new_password !== fd.get("confirm_password"))
                        return setError("รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน");
                    const check = passwordChange.safeParse(input);
                    if (!check.success) return setError(check.error.issues[0]?.message ?? "รหัสผ่านไม่ถูกต้อง");
                    const res = await changePassword(check.data);
                    if (!res.ok) return setError(res.message);
                    toast.success("เปลี่ยนรหัสผ่านแล้ว", { description: "ครั้งหน้าเข้าสู่ระบบด้วยรหัสใหม่" });
                    setNext("");
                    formRef.current?.reset();
                });
            }}
        >
            <h2 id="pw-title" className="flex items-center gap-2 text-lg">
                <KeyRound aria-hidden="true" className="size-5 text-primary" /> เปลี่ยนรหัสผ่าน
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2 sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">
                    <Label htmlFor="current_password">รหัสผ่านเดิม</Label>
                    <Input id="current_password" name="current_password" type="password" autoComplete="current-password" required />
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="new_password">รหัสผ่านใหม่</Label>
                    <Input
                        id="new_password"
                        name="new_password"
                        type="password"
                        autoComplete="new-password"
                        required
                        value={next}
                        onChange={(e) => setNext(e.target.value)}
                        aria-describedby="new_password-rules"
                    />
                    <PasswordStrength id="new_password-rules" value={next} />
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="confirm_password">ยืนยันรหัสผ่านใหม่</Label>
                    <Input id="confirm_password" name="confirm_password" type="password" autoComplete="new-password" required />
                </div>
            </div>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
            <Button type="submit" loading={pending} className="w-fit">
                เปลี่ยนรหัสผ่าน
            </Button>
        </form>
    );
}

/**
 * เปลี่ยนอีเมลเอง: Supabase ส่งลิงก์ยืนยันไปอีเมลใหม่ → อีเมลเปลี่ยนจริงหลังกดลิงก์เท่านั้น
 * จากนั้น trigger ในฐานข้อมูล sync เข้า profiles + บันทึกประวัติ (migration 20261230000000_profile_v2.sql)
 */
export function EmailChangeForm({ current }: { current: string | null }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [sentTo, setSentTo] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    return (
        <form
            id="email"
            aria-labelledby="email-title"
            className={`${card} scroll-mt-24`}
            onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                start(async () => {
                    setError(null);
                    const email = String(fd.get("new_email") ?? "")
                        .trim()
                        .toLowerCase();
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("อีเมลไม่ถูกต้อง");
                    if (email === current) return setError("เป็นอีเมลเดิมอยู่แล้ว");
                    const { data, error: err } = await getBrowserClient().auth.updateUser(
                        { email },
                        { emailRedirectTo: `${window.location.origin}/auth/callback?next=/account/settings` },
                    );
                    if (err)
                        return setError(
                            /already|exists|registered/i.test(err.message)
                                ? "อีเมลนี้มีบัญชีอยู่แล้ว"
                                : "เปลี่ยนอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง",
                        );
                    // โหมดพัฒนาบนเครื่องเปลี่ยนทันที (ไม่มีอีเมลยืนยัน) · ของจริงรอกดลิงก์
                    if (data.user?.email?.toLowerCase() === email) {
                        toast.success("เปลี่ยนอีเมลแล้ว");
                        router.refresh();
                    } else setSentTo(email);
                });
            }}
        >
            <h2 id="email-title" className="flex items-center gap-2 text-lg">
                <Mail aria-hidden="true" className="size-5 text-primary" /> เปลี่ยนอีเมล
            </h2>
            <p className="text-sm text-muted-foreground">
                อีเมลปัจจุบัน: <strong className="text-foreground">{current ?? "—"}</strong>
            </p>
            {sentTo ? (
                <p role="status" className="rounded-xl bg-pastel-mint p-4 text-sm">
                    ส่งลิงก์ยืนยันไปที่ <strong>{sentTo}</strong> แล้ว — กดลิงก์ในอีเมลเพื่อยืนยัน อีเมลจะเปลี่ยนหลังยืนยันเท่านั้น
                </p>
            ) : (
                <div className="flex flex-wrap items-end gap-2">
                    <div className="flex min-w-60 flex-1 flex-col gap-2">
                        <Label htmlFor="new_email">อีเมลใหม่</Label>
                        <Input id="new_email" name="new_email" type="email" autoComplete="email" required maxLength={200} />
                    </div>
                    <Button type="submit" loading={pending}>
                        ส่งลิงก์ยืนยัน
                    </Button>
                </div>
            )}
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </form>
    );
}
