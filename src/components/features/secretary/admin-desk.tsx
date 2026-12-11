"use client";

import { ClipboardList, LockKeyhole, Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { readSecretaryFinancial, readSecretaryWork, saveSecretary, testSecretaryGemini } from "@/app/actions/secretary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm } from "@/components/ui/overlay";
import { type Provider, PROVIDER_LABEL, type SecretaryAdmin, type SecretaryFinancial } from "@/lib/secretary";
import { formatTHB } from "@/lib/validators";
import { AdminPreview } from "@/components/features/admin/admin-preview";

import SecretaryChat from "./chat";

const queues = [
    ["to_deliver", "รอส่งมอบ", "/admin/orders"],
    ["low_stock", "สต๊อกใกล้หมด", "/admin/inventory"],
    ["tickets", "เรื่องแจ้งปัญหา", "/admin/support"],
    ["claims", "เคลมที่ยังเปิดอยู่", "/admin/support"],
    ["reviews", "รีวิวรอตรวจ", "/admin/reviews"],
    ["redemptions", "รายการแลกรางวัล", "/admin/redemption"],
] as const;

export default function SecretaryDesk({
    initial,
    groups,
    ownerId,
}: {
    initial: SecretaryAdmin;
    groups: { group: string; items: { href: string; label: string }[] }[];
    ownerId: string;
}) {
    const [saved, setSaved] = useState(initial.config);
    const [draft, setDraft] = useState(initial.config);
    const [work, setWork] = useState<Partial<Record<(typeof queues)[number][0], number>> | null>(null);
    const [financial, setFinancial] = useState<SecretaryFinancial | null>(null);
    const [status, setStatus] = useState("");
    const [error, setError] = useState("");
    const [pending, run] = useTransition();
    const [geminiPending, runGeminiTest] = useTransition();
    const [geminiTest, setGeminiTest] = useState<{ ok: boolean; message: string }>();
    const accessibleLinks = new Set(groups.flatMap((group) => group.items.map((item) => item.href)));
    const usage = initial.usage;

    // Gemini เป็นบริการภายนอกที่อาจคิดเงินเมื่อเกิน Free tier → ถามยืนยันครั้งแรก (API ตอบ 422 paid_confirm_required ถ้าไม่ยืนยัน)
    async function confirmPaid() {
        return confirm({
            title: "ยืนยันใช้ Google Gemini",
            description: `Gemini เป็นบริการของ Google อาจมีค่าใช้จ่ายเมื่อใช้เกินโควตาฟรี และ Free tier อาจนำข้อความไปปรับปรุงบริการ · ร้านจำกัดไว้บัญชีละ ${draft.user_daily_limit} ครั้ง/วัน รวมทั้งร้าน ${draft.store_daily_limit} ครั้ง/วัน ครบแล้วตอบจากคู่มือร้านเอง`,
            confirmText: "ยืนยัน ใช้ Gemini",
        });
    }

    function connectGemini() {
        runGeminiTest(async () => {
            setGeminiTest(undefined);
            setStatus("");
            setError("");
            const test = await testSecretaryGemini();
            if (!test.ok) {
                setGeminiTest({ ok: false, message: test.error });
                return;
            }
            if (saved.provider !== "gemini" || !saved.paid_confirmed) {
                if (!saved.paid_confirmed && !(await confirmPaid())) {
                    setGeminiTest({ ok: true, message: "Gemini ตอบได้ แต่ยังไม่ได้เปิดใช้ (ยังไม่ยืนยันค่าใช้จ่าย)" });
                    return;
                }
                const result = await saveSecretary({ ...saved, provider: "gemini", paid_confirmed: true });
                if (!result.ok) {
                    setGeminiTest({ ok: false, message: result.error });
                    return;
                }
                setSaved(result.data);
                setDraft((current) => ({ ...current, provider: "gemini", paid_confirmed: true }));
            }
            setGeminiTest({ ok: true, message: "Gemini ตอบกลับสำเร็จและพร้อมใช้ในแชต" });
        });
    }

    function save() {
        run(async () => {
            setError("");
            setStatus("");
            let input = draft;
            if (draft.provider === "gemini" && !draft.paid_confirmed) {
                if (!(await confirmPaid())) return;
                input = { ...draft, paid_confirmed: true };
            }
            const result = await saveSecretary(input);
            if (result.ok) {
                setDraft(result.data);
                setSaved(result.data);
                setStatus("บันทึกการตั้งค่าแล้ว");
            } else setError(result.error);
        });
    }

    function previewWork() {
        run(async () => {
            setError("");
            const result = await readSecretaryWork();
            if (result.ok) setWork(result.data);
            else setError(result.error);
        });
    }

    // ถามยืนยันด้วย confirm ของชุด UI (กฎ client/CLAUDE.md ห้ามใช้ window.confirm)
    async function previewFinancial() {
        if (!(await confirm({ title: "เปิดตัวอย่างยอดขายและกำไรในหน้านี้?", confirmText: "เปิดดู" }))) return;
        run(async () => {
            setError("");
            const result = await readSecretaryFinancial();
            if (result.ok) setFinancial(result.data);
            else setError(result.error);
        });
    }

    return (
        <>
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(20rem,1fr)]">
                <SecretaryChat
                    key={saved.provider}
                    name={saved.name}
                    canAskAi={
                        saved.provider !== "guide" &&
                        initial.available[saved.provider] &&
                        (saved.provider !== "gemini" || saved.paid_confirmed)
                    }
                    dailyLimit={saved.user_daily_limit}
                    external={saved.provider === "gemini"}
                    admin
                    avatarOwnerId={ownerId}
                />
                <div className="space-y-4">
                    <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
                        <h2 className="flex items-center gap-2 font-display text-lg">
                            <ClipboardList className="size-4 text-primary" aria-hidden="true" /> ตัวอย่างงานจริง
                        </h2>
                        <Button type="button" variant="soft" disabled={pending} onClick={previewWork}>
                            {work ? "อัปเดตคิวงาน" : "เปิดตัวอย่างคิวงาน"}
                        </Button>
                        {work && (
                            <dl className="space-y-1">
                                {queues
                                    .filter(([, , href]) => accessibleLinks.has(href))
                                    .map(([key, label, href]) => (
                                        <div
                                            key={key}
                                            className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-sm"
                                        >
                                            <dt>
                                                <Link href={href} className="hover:underline">
                                                    {label}
                                                </Link>
                                            </dt>
                                            <dd className="font-medium tabular-nums">{work[key] ?? 0}</dd>
                                        </div>
                                    ))}
                                {!queues.some(([, , href]) => accessibleLinks.has(href)) && (
                                    <p className="text-sm text-muted-foreground">ไม่มีคิวงานในเมนูที่บัญชีนี้เข้าถึงได้</p>
                                )}
                            </dl>
                        )}
                        {initial.canReadFinancial && (
                            <div className="space-y-2 border-t border-border pt-3">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={pending}
                                    onClick={financial ? () => setFinancial(null) : previewFinancial}
                                >
                                    <LockKeyhole aria-hidden="true" />{" "}
                                    {financial ? "ซ่อนตัวอย่างการเงิน" : "ยืนยันเปิดตัวอย่างการเงิน"}
                                </Button>
                                {financial && (
                                    <dl className="grid gap-2 rounded-xl bg-muted p-3 text-sm">
                                        <div>
                                            <dt>ยอดขายวันนี้</dt>
                                            <dd className="font-medium">{formatTHB(financial.sales)}</dd>
                                        </div>
                                        <div>
                                            <dt>กำไรขั้นต้น</dt>
                                            <dd className="font-medium">
                                                {financial.profit === null ? "—" : formatTHB(financial.profit)}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>คำสั่งซื้อ</dt>
                                            <dd className="font-medium">{financial.orders}</dd>
                                        </div>
                                    </dl>
                                )}
                            </div>
                        )}
                    </section>
                    <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
                        <h2 className="flex items-center gap-2 font-display text-lg">
                            <Settings className="size-4 text-primary" aria-hidden="true" /> ตั้งชื่อและเชื่อม AI
                        </h2>
                        {!initial.canConfigure && (
                            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />{" "}
                                การแก้ไขต้องมีสิทธิ์ตั้งค่าร้านและยืนยัน 2FA
                            </p>
                        )}
                        {initial.canConfigure && (
                            <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3 text-sm">
                                <h3 className="font-medium">เชื่อม Google Gemini ของเจ้าของร้าน</h3>
                                {initial.available.gemini ? (
                                    <p className="text-muted-foreground">
                                        ตั้งค่า API แล้ว{initial.geminiModel && ` · ${initial.geminiModel}`}
                                    </p>
                                ) : (
                                    <p className="text-muted-foreground">
                                        สร้างคีย์ด้วยบัญชี Google ของเจ้าของร้าน แล้วใส่ <code>GEMINI_API_KEY</code> และ{" "}
                                        <code>GEMINI_MODEL</code> ใน environment ของ API จากนั้นเริ่ม API ใหม่
                                        และเปิดหน้านี้อีกครั้ง
                                    </p>
                                )}
                                {initial.available.gemini ? (
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={pending}
                                        loading={geminiPending}
                                        onClick={connectGemini}
                                    >
                                        {saved.provider === "gemini" ? "ทดสอบการเชื่อมต่อ Gemini" : "เชื่อม Google Gemini"}
                                    </Button>
                                ) : (
                                    <Button asChild size="sm">
                                        <a href="https://aistudio.google.com/api-keys" target="_blank" rel="noreferrer">
                                            เชื่อม Google Gemini
                                        </a>
                                    </Button>
                                )}
                                {geminiTest && (
                                    <p role="status" className={geminiTest.ok ? "text-primary" : "text-destructive"}>
                                        {geminiTest.message}
                                    </p>
                                )}
                            </div>
                        )}
                        <form
                            className="space-y-3"
                            onSubmit={(event) => {
                                event.preventDefault();
                                save();
                            }}
                        >
                            <fieldset
                                disabled={pending || geminiPending || !initial.canConfigure}
                                className="space-y-3 disabled:opacity-70"
                            >
                                <label className="block text-sm">
                                    ชื่อเลขา
                                    <Input
                                        className="mt-1"
                                        required
                                        maxLength={40}
                                        value={draft.name}
                                        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                                    />
                                </label>
                                <label className="block text-sm">
                                    ผู้ให้บริการ
                                    <select
                                        className="mt-1 block w-full rounded-xl border border-input bg-background p-2"
                                        value={draft.provider}
                                        onChange={(event) =>
                                            setDraft({ ...draft, provider: event.target.value as Provider })
                                        }
                                    >
                                        {(Object.keys(PROVIDER_LABEL) as Provider[]).map((provider) => (
                                            <option
                                                key={provider}
                                                value={provider}
                                                disabled={!initial.available[provider]}
                                            >
                                                {PROVIDER_LABEL[provider]}
                                                {initial.available[provider] ? "" : " · รอค่าจากเซิร์ฟเวอร์"}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={draft.customer_enabled}
                                        onChange={(event) =>
                                            setDraft({ ...draft, customer_enabled: event.target.checked })
                                        }
                                    />{" "}
                                    แสดงผู้ช่วยในหน้าแจ้งปัญหาและ FAQ
                                </label>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={draft.customer_ai}
                                        onChange={(event) => setDraft({ ...draft, customer_ai: event.target.checked })}
                                    />{" "}
                                    ให้ลูกค้าเลือกเปิดใช้โมเดล AI
                                </label>
                                {/* เพดาน AI ต่อวัน (API secretary-quota.ts) ครบแล้วตอบจากคู่มือร้านเอง */}
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="block text-sm">
                                        ใช้ AI ได้ต่อบัญชี (ครั้ง/วัน)
                                        <Input
                                            className="mt-1"
                                            type="number"
                                            min={1}
                                            max={200}
                                            required
                                            value={draft.user_daily_limit}
                                            onChange={(event) =>
                                                setDraft({ ...draft, user_daily_limit: Number(event.target.value) })
                                            }
                                        />
                                    </label>
                                    <label className="block text-sm">
                                        รวมทั้งร้าน (ครั้ง/วัน)
                                        <Input
                                            className="mt-1"
                                            type="number"
                                            min={1}
                                            max={10000}
                                            required
                                            value={draft.store_daily_limit}
                                            onChange={(event) =>
                                                setDraft({ ...draft, store_daily_limit: Number(event.target.value) })
                                            }
                                        />
                                    </label>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    วันนี้ใช้ AI ไปแล้ว: ทั้งร้าน {usage.store}/{usage.store_limit} ครั้ง · บัญชีคุณ{" "}
                                    {usage.mine}/{usage.user_limit} ครั้ง (นับเฉพาะครั้งที่ส่งให้โมเดล เริ่มนับใหม่เที่ยงคืน)
                                </p>
                                <AdminPreview caption="หัวข้อและตัวเลือกที่ลูกค้าจะเห็นในหน้าแจ้งปัญหาและคำถามที่พบบ่อย">
                                    {draft.customer_enabled ? (
                                        <>
                                            <p className="break-words font-display text-lg">
                                                คุยกับ{draft.name.trim() || "ชื่อเลขา"}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {draft.customer_ai && draft.provider !== "guide"
                                                    ? `ผู้ใช้เลือกใช้ ${PROVIDER_LABEL[draft.provider]} ได้`
                                                    : "ตอบจากคู่มือร้าน"}
                                            </p>
                                        </>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">ซ่อนผู้ช่วยในหน้าลูกค้า</p>
                                    )}
                                </AdminPreview>
                                <Button type="submit">บันทึกการตั้งค่า</Button>
                            </fieldset>
                        </form>
                    </section>
                    {status && (
                        <p role="status" className="text-sm text-primary">
                            {status}
                        </p>
                    )}
                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}
                </div>
            </div>
            <section className="mt-5 rounded-2xl border border-border bg-card p-5">
                <h2 className="mb-3 font-display text-lg">สารบัญหลังบ้านตามสิทธิ์ของคุณ</h2>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {groups.map(({ group, items }) => (
                        <details key={group} className="rounded-xl bg-muted p-3 text-sm">
                            <summary className="cursor-pointer font-medium">{group}</summary>
                            <ul className="mt-2 space-y-1">
                                {items.map(({ href, label }) => (
                                    <li key={href}>
                                        <Link className="text-primary hover:underline" href={href}>
                                            {label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </details>
                    ))}
                </div>
            </section>
        </>
    );
}
