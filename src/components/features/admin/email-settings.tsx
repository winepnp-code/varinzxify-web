"use client";

import { Mail, Send } from "lucide-react";
import { useState, useTransition } from "react";

import { testEmail } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";

const PROVIDER = {
    resend: { label: "Resend", tone: "mint" as const },
    smtp: { label: "SMTP (เช่น Gmail)", tone: "mint" as const },
};

/**
 * การ์ด "อีเมลถึงลูกค้า" (หน้า ตั้งค่าระบบ /admin/settings?group=system)
 *   แสดงช่องทางที่ใช้ส่ง (ตั้งที่ env ฝั่ง API: RESEND_API_KEY หรือ SMTP_*) — หน้าเว็บไม่เคยเห็นคีย์/รหัสผ่าน
 *   ส่งอีเมลทดสอบ → testEmail (app/actions/admin.ts) → API POST /admin/email/test
 */
export default function EmailSettings({ provider, from }: { provider: "resend" | "smtp" | null; from: string | null }) {
    const [to, setTo] = useState("");
    const [pending, start] = useTransition();
    const p = provider ? PROVIDER[provider] : null;

    return (
        <section className="mb-6 rounded-2xl border border-border bg-card shadow-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg">
                    <Mail aria-hidden="true" className="size-5 text-primary" /> อีเมลถึงลูกค้า
                </h2>
                <Badge tone={p?.tone ?? "peach"}>{p ? `ใช้ ${p.label}` : "ยังไม่ได้ตั้งค่า"}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
                ใบเสร็จ ใบกำกับภาษี แจ้งยกเลิกใบ และแจ้งสิทธิ์ใกล้หมด ส่งจากช่องทางนี้
                {from ? (
                    <>
                        {" "}
                        · ผู้ส่ง <b className="text-foreground">{from}</b>
                    </>
                ) : null}
            </p>
            {!provider && (
                <div className="mt-3 rounded-lg bg-pastel-peach px-4 py-3 text-sm">
                    <p className="font-medium">ตั้งค่าที่ไฟล์ env ฝั่ง API (varinzxify-api/.env.local และ Vercel) แล้วรีสตาร์ท</p>
                    <ul className="mt-1 list-disc space-y-0.5 ps-5 text-muted-foreground">
                        <li>
                            Gmail: <code>SMTP_HOST=smtp.gmail.com</code> · <code>SMTP_PORT=465</code> ·{" "}
                            <code>SMTP_USER=อีเมลร้าน</code> · <code>SMTP_PASS=รหัสผ่านแอป</code> (เปิด 2-Step Verification ก่อน)
                        </li>
                        <li>
                            หรือ Resend: <code>RESEND_API_KEY=re_…</code> + <code>EMAIL_FROM</code> ที่โดเมนยืนยันแล้ว
                        </li>
                    </ul>
                </div>
            )}
            <form
                className="mt-4 flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    start(async () => {
                        toast.result(await testEmail(to.trim()), `ส่งอีเมลทดสอบไปที่ ${to.trim()} แล้ว ตรวจในกล่องอีเมล (และโฟลเดอร์สแปม)`);
                    });
                }}
            >
                <label className="min-w-60 flex-1 space-y-1 text-sm">
                    <span className="font-medium">ส่งอีเมลทดสอบไปที่</span>
                    <Input
                        type="email"
                        required
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        placeholder="อีเมลของคุณ"
                        aria-describedby="email-test-hint"
                    />
                </label>
                <Button type="submit" variant="soft" loading={pending} disabled={!provider}>
                    {pending ? null : <Send aria-hidden="true" />} ส่งอีเมลทดสอบ
                </Button>
            </form>
            <p id="email-test-hint" className="mt-1 text-xs text-muted-foreground">
                ได้รับแล้ว = ลูกค้าได้รับอีเมลจากร้านแน่นอน · ไม่ได้รับ ระบบจะบอกสาเหตุ (เช่น รหัสผ่านแอปไม่ถูก)
            </p>
        </section>
    );
}
