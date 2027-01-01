"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveTopupPricing, saveTopupRate, syncTopupPrices } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import type { WepayTab } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";

type Mode = "cost_plus" | "face_plus";
type Round = "none" | "baht" | "five";
export type Rule = { mode: Mode; markup_percent: number; markup_baht: number; round: Round; cap_at_face: boolean;
    /** กำไรจากตัวแทน (บวกจากทุน) · ว่างทั้งคู่ = ไม่มีราคาตัวแทน */
    agent_markup_percent?: number | null; agent_markup_baht?: number | null };
type RuleRow = Rule & { type: WepayTab; company_id: string };
type RateRow = { type: WepayTab; company_id: string; discount_percent: number; source: string; synced_at: string };
type LogRow = {
    id: number | string;
    type: string;
    company_id: string;
    variant_code: string;
    old_price_satang: number | null;
    new_price_satang: number | null;
    active: boolean | null;
    reason: string | null;
    created_at: string;
};

/**
 * ตัวอย่างราคา (สตางค์) — สูตรเดียวกับ salePrice() ใน varinzxify-api/src/modules/game-topup/topup-pricing.ts
 * ใช้แค่แสดงตัวอย่างสดตอนแก้ฟอร์ม ราคาจริงคำนวณที่ API เสมอ (หน้าเว็บ import โค้ด API ไม่ได้ จึงคัดลอกสูตรมา)
 */
function preview(faceBaht: number, discount: number, r: Rule) {
    const face = Math.round(faceBaht * 100);
    const cost = Math.max(0, Math.round((face * (100 - Math.min(100, Math.max(0, discount)))) / 100));
    const base = r.mode === "cost_plus" ? cost : face;
    let price = Math.ceil(base + (base * r.markup_percent) / 100 + r.markup_baht * 100);
    if (r.round === "baht") price = Math.ceil(price / 100) * 100;
    if (r.round === "five") price = Math.ceil(price / 500) * 500;
    if (r.cap_at_face) price = Math.min(price, face);
    price = Math.max(price, cost, 1);
    // ราคาตัวแทน — สูตรเดียวกับ agentPrice() ฝั่ง API
    const hasAgent = r.agent_markup_percent != null || r.agent_markup_baht != null;
    const agentRaw = Math.ceil(cost + (cost * (r.agent_markup_percent ?? 0)) / 100 + (r.agent_markup_baht ?? 0) * 100);
    const agent = hasAgent ? Math.max(Math.min(agentRaw, price), cost, 1) : null;
    return { sale: price, cost, profit: price - cost, agent };
}

const MODE_TEXT: Record<Mode, string> = {
    cost_plus: "ทุนจริง + กำไร (ทุน = ราคาหน้าบัตร − ส่วนลด wePAY)",
    face_plus: "ราคาหน้าบัตร + ค่าบริการ (ส่วนลด wePAY เป็นกำไรร้าน)",
};

/**
 * การ์ด "กฎกำไร" ของแต่ละประเภท (หลังบ้าน /admin/game-topup?tab=)
 *   - กฎทั้งประเภท (company_id "*") + กฎรายค่ายที่ตั้งไว้ (ลบได้ = กลับไปใช้กฎทั้งประเภท)
 *   - ตัวอย่างราคาสดตอนแก้ · บันทึก → API PUT /admin/game-topup/pricing แล้วระบบคำนวณราคาใหม่ทุกแพ็กเกจทันที
 *   - กรอกส่วนลด wePAY เอง (สำรองเมื่อ wePAY ไม่บอก) → PUT /admin/game-topup/rates
 *   - ซิงก์ราคาตอนนี้ (ปกติอัตโนมัติทุก 10 นาที) → POST /admin/game-topup/sync · ประวัติราคา → GET /admin/game-topup/sync-log
 */
export default function TopupPricingCard({
    type,
    rules,
    rates,
    log,
    companies,
}: {
    type: WepayTab;
    rules: RuleRow[];
    rates: RateRow[];
    log: LogRow[];
    companies: { company_id: string; name: string }[];
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const base = rules.find((r) => r.type === type && r.company_id === "*");
    const [company, setCompany] = useState("*");
    const current = rules.find((r) => r.type === type && r.company_id === company) ?? base;
    const [rule, setRule] = useState<Rule>(
        current ?? { mode: "face_plus", markup_percent: 0, markup_baht: 0, round: "none", cap_at_face: true },
    );
    const [rateCompany, setRateCompany] = useState(companies[0]?.company_id ?? "");
    const [ratePercent, setRatePercent] = useState("");
    const own = rules.filter((r) => r.type === type && r.company_id !== "*");
    const myRates = rates.filter((r) => r.type === type);
    const discount = company === "*" ? 0 : (myRates.find((r) => r.company_id === company)?.discount_percent ?? 0);
    const ex = preview(100, discount || 3, rule); // ยังไม่รู้ส่วนลด → ตัวอย่างใช้ 3%
    const set = <K extends keyof Rule>(k: K, v: Rule[K]) => setRule((r) => ({ ...r, [k]: v }));

    function pickCompany(c: string) {
        setCompany(c);
        const r = rules.find((x) => x.type === type && x.company_id === c) ?? base;
        if (r)
            setRule({
                mode: r.mode,
                markup_percent: r.markup_percent,
                markup_baht: r.markup_baht,
                round: r.round,
                cap_at_face: r.cap_at_face,
                agent_markup_percent: r.agent_markup_percent,
                agent_markup_baht: r.agent_markup_baht,
            });
    }

    async function save() {
        if (!(rule.markup_percent >= 0 && rule.markup_percent <= 300)) return toast.error("% ต้องอยู่ระหว่าง 0–300");
        if (!(rule.markup_baht >= 0 && rule.markup_baht <= 10000)) return toast.error("บาทต้องอยู่ระหว่าง 0–10,000");
        const { agent_markup_percent: ap, agent_markup_baht: ab } = rule;
        if (ap != null && !(ap >= 0 && ap <= 300)) return toast.error("กำไรตัวแทน % ต้องอยู่ระหว่าง 0–300");
        if (ab != null && !(ab >= 0 && ab <= 10000)) return toast.error("กำไรตัวแทนบาทต้องอยู่ระหว่าง 0–10,000");
        const ok = await confirm({
            title: company === "*" ? "ใช้กฎนี้กับทั้งประเภท?" : `ใช้กฎนี้กับ ${company}?`,
            description: "ราคาขายของทุกแพ็กเกจที่นำเข้าแล้วจะคำนวณใหม่ทันที",
            confirmText: "บันทึกกฎกำไร",
        });
        if (!ok) return;
        start(async () => {
            const r = await saveTopupPricing({ type, company_id: company, ...rule });
            toast.result(r, r.ok ? `บันทึกแล้ว · เปลี่ยนราคา ${r.data.sync.updated} แพ็กเกจ` : "");
            if (r.ok) router.refresh();
        });
    }

    async function reset(c: string) {
        if (!(await confirm({ title: `ลบกฎของ ${c}?`, description: "กลับไปใช้กฎทั้งประเภท", danger: true })))
            return;
        start(async () => {
            const r = await saveTopupPricing({ type, company_id: c, reset: true });
            toast.result(r, "ลบกฎรายค่ายแล้ว");
            if (r.ok) {
                if (company === c) pickCompany("*");
                router.refresh();
            }
        });
    }

    function saveRate(clear: boolean) {
        const n = Number(ratePercent);
        if (!rateCompany) return toast.error("เลือกค่ายก่อน");
        if (!clear && !(ratePercent.trim() && n >= 0 && n <= 50)) return toast.error("ส่วนลดต้องอยู่ระหว่าง 0–50%");
        start(async () => {
            const r = await saveTopupRate({ type, company_id: rateCompany, discount_percent: clear ? null : n });
            toast.result(r, clear ? "ล้างค่าที่กรอกแล้ว ระบบจะเรียนรู้จาก wePAY ใหม่" : "บันทึกส่วนลดแล้ว");
            if (r.ok) router.refresh();
        });
    }

    function sync() {
        start(async () => {
            const r = await syncTopupPrices();
            toast.result(
                r,
                r.ok
                    ? `ซิงก์แล้ว · ส่วนลด ${r.data.rates_checked} ค่าย · ราคาเปลี่ยน ${r.data.updated} · ปิด ${r.data.disabled} · เปิด ${r.data.enabled}${r.data.errors ? ` · ผิดพลาด ${r.data.errors}` : ""}`
                    : "",
            );
            if (r.ok) router.refresh();
        });
    }

    return (
        <section aria-labelledby="pricing" className="mb-6 space-y-4 rounded-2xl border border-border bg-card shadow-sm p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="pricing" className="text-lg font-medium">
                    กฎกำไร
                </h2>
                <Button size="sm" variant="soft" loading={pending} onClick={sync}>
                    ซิงก์ราคาจาก wePAY ตอนนี้
                </Button>
            </div>
            <p className="text-sm text-muted-foreground">
                ราคาส่งจาก wePAY อัปเดตอัตโนมัติทุก 10 นาที แล้วคำนวณราคาขายตามกฎนี้ · ตั้งทั้งประเภท หรือรายค่าย (รายค่ายชนะ)
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                    <Label htmlFor="pr-company">ใช้กับ</Label>
                    <select
                        id="pr-company"
                        value={company}
                        onChange={(e) => pickCompany(e.target.value)}
                        className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                        <option value="*">ทั้งประเภท (ค่าเริ่มต้น)</option>
                        {companies.map((c) => (
                            <option key={c.company_id} value={c.company_id}>
                                {c.name} ({c.company_id})
                            </option>
                        ))}
                    </select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="pr-mode">วิธีคิดราคา</Label>
                    <select
                        id="pr-mode"
                        value={rule.mode}
                        onChange={(e) => set("mode", e.target.value as Mode)}
                        className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                        {(Object.keys(MODE_TEXT) as Mode[]).map((m) => (
                            <option key={m} value={m}>
                                {MODE_TEXT[m]}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="pr-pct">{rule.mode === "cost_plus" ? "กำไร %" : "ค่าบริการ %"}</Label>
                    <Input
                        id="pr-pct"
                        type="number"
                        min={0}
                        max={300}
                        step="0.1"
                        value={rule.markup_percent}
                        onChange={(e) => set("markup_percent", Number(e.target.value))}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="pr-baht">{rule.mode === "cost_plus" ? "กำไร บาท/รายการ" : "ค่าบริการ บาท/รายการ"}</Label>
                    <Input
                        id="pr-baht"
                        type="number"
                        min={0}
                        max={10000}
                        step="0.5"
                        value={rule.markup_baht}
                        onChange={(e) => set("markup_baht", Number(e.target.value))}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="pr-round">ปัดเศษ</Label>
                    <select
                        id="pr-round"
                        value={rule.round}
                        onChange={(e) => set("round", e.target.value as Round)}
                        className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                        <option value="none">ไม่ปัด (สตางค์)</option>
                        <option value="baht">ปัดขึ้นเป็นบาท</option>
                        <option value="five">ปัดขึ้นทีละ 5 บาท</option>
                    </select>
                </div>
                <label className="flex items-center gap-2 text-sm sm:col-span-3">
                    <input
                        type="checkbox"
                        checked={rule.cap_at_face}
                        onChange={(e) => set("cap_at_face", e.target.checked)}
                    />
                    ไม่ขายเกินราคาหน้าบัตร (ถ้าจะบวกราคาปลีกเพิ่มจากหน้าบัตร ให้เอาติ๊กออก)
                </label>
                {/* ราคาตัวแทน: ใช้กับลูกค้าที่ตั้งเป็นตัวแทน (/admin/customers) · จ่ายบิลไม่มีราคาตัวแทน */}
                {type !== "billpay" && (
                    <fieldset className="grid gap-3 sm:col-span-3 sm:grid-cols-2">
                        <legend className="mb-1.5 text-sm font-medium">
                            กำไรจากตัวแทน (บวกจากทุนจริง · เว้นว่างทั้งคู่ = ตัวแทนจ่ายราคาปลีก)
                        </legend>
                        <div className="space-y-1.5">
                            <Label htmlFor="pr-agent-pct">กำไรตัวแทน %</Label>
                            <Input
                                id="pr-agent-pct"
                                type="number"
                                min={0}
                                max={300}
                                step="0.1"
                                value={rule.agent_markup_percent ?? ""}
                                onChange={(e) =>
                                    set("agent_markup_percent", e.target.value === "" ? null : Number(e.target.value))
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="pr-agent-baht">กำไรตัวแทน บาท/รายการ</Label>
                            <Input
                                id="pr-agent-baht"
                                type="number"
                                min={0}
                                max={10000}
                                step="0.5"
                                value={rule.agent_markup_baht ?? ""}
                                onChange={(e) =>
                                    set("agent_markup_baht", e.target.value === "" ? null : Number(e.target.value))
                                }
                            />
                        </div>
                    </fieldset>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted p-3 text-sm">
                <p>
                    ตัวอย่าง ยอด 100 บาท (ส่วนลด {discount || 3}%{discount ? "" : " สมมติ"}): ขาย{" "}
                    <b>{formatTHB(ex.sale)}</b> · ทุน {formatTHB(ex.cost)} ·{" "}
                    <span className="text-success">กำไร {formatTHB(ex.profit)}</span>
                    {type !== "billpay" && (
                        <>
                            {" "}
                            · ตัวแทนจ่าย <b>{formatTHB(ex.agent ?? ex.sale)}</b>
                            {ex.agent === null ? " (ยังไม่ตั้ง ใช้ราคาปลีก)" : ""}
                        </>
                    )}
                </p>
                <Button size="sm" loading={pending} onClick={save}>
                    บันทึกกฎกำไร
                </Button>
            </div>

            {own.length > 0 && (
                <div className="space-y-1 text-sm">
                    <p className="font-medium">กฎรายค่ายที่ตั้งไว้</p>
                    <ul className="flex flex-wrap gap-2">
                        {own.map((r) => (
                            <li
                                key={r.company_id}
                                className="flex items-center gap-2 rounded-full border border-border px-3 py-1"
                            >
                                {r.company_id}: {r.mode === "cost_plus" ? "ทุน" : "หน้าบัตร"} +{r.markup_percent}%
                                {r.markup_baht ? ` +฿${r.markup_baht}` : ""}
                                <button
                                    type="button"
                                    className="text-xs text-destructive hover:underline"
                                    onClick={() => reset(r.company_id)}
                                >
                                    ลบ
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <details className="rounded-lg border border-border p-3 text-sm">
                <summary className="cursor-pointer font-medium">ส่วนลด wePAY ({myRates.length} ค่ายที่รู้แล้ว)</summary>
                <div className="mt-3 space-y-3">
                    {myRates.length > 0 && (
                        <ul className="grid gap-1 sm:grid-cols-2">
                            {myRates.map((r) => (
                                <li key={r.company_id} className="flex justify-between gap-2">
                                    <span>{r.company_id}</span>
                                    <span>
                                        {r.discount_percent}%{" "}
                                        <span className="text-xs text-muted-foreground">
                                            {r.source === "admin" ? "กรอกเอง" : r.source === "paid" ? "จากยอดจ่ายจริง" : "จาก wePAY"}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="flex flex-wrap items-end gap-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="rate-company">ค่าย</Label>
                            <select
                                id="rate-company"
                                value={rateCompany}
                                onChange={(e) => setRateCompany(e.target.value)}
                                className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
                            >
                                {companies.map((c) => (
                                    <option key={c.company_id} value={c.company_id}>
                                        {c.company_id}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="w-28 space-y-1.5">
                            <Label htmlFor="rate-pct">ส่วนลด %</Label>
                            <Input
                                id="rate-pct"
                                inputMode="decimal"
                                value={ratePercent}
                                onChange={(e) => setRatePercent(e.target.value)}
                            />
                        </div>
                        <Button size="sm" variant="soft" loading={pending} onClick={() => saveRate(false)}>
                            บันทึก
                        </Button>
                        <Button size="sm" variant="ghost" disabled={pending} onClick={() => saveRate(true)}>
                            ล้างค่าที่กรอก
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        ปกติระบบถาม wePAY เองและเรียนรู้จากยอดที่ wePAY ตัดจริง กรอกเองเมื่อ wePAY ไม่บอกส่วนลด (ค่าที่กรอกเองซิงก์จะไม่ทับ)
                    </p>
                </div>
            </details>

            <details className="rounded-lg border border-border p-3 text-sm">
                <summary className="cursor-pointer font-medium">ประวัติราคาเปลี่ยนล่าสุด ({log.length})</summary>
                {log.length === 0 ? (
                    <p className="mt-2 text-muted-foreground">ยังไม่มีการเปลี่ยนแปลง</p>
                ) : (
                    <div className="mt-2 max-h-72 overflow-y-auto">
                        {/* มือถือ: แต่ละการเปลี่ยนเป็นการ์ด (vz-card-table ใน styles/globals.css) */}
                        <table className="vz-card-table w-full text-xs">
                            <tbody className="divide-y divide-border">
                                {log.map((l) => (
                                    <tr key={l.id}>
                                        <td className="py-1 pr-2 text-muted-foreground">
                                            {new Date(l.created_at).toLocaleString("th-TH", {
                                                dateStyle: "short",
                                                timeStyle: "short",
                                            })}
                                        </td>
                                        <td className="py-1 pr-2" data-label="แพ็กเกจ">{l.variant_code}</td>
                                        <td className="py-1 pr-2" data-label="ราคา">
                                            {l.old_price_satang !== null && l.new_price_satang !== null
                                                ? `${formatTHB(l.old_price_satang)} → ${formatTHB(l.new_price_satang)}`
                                                : l.active === false
                                                  ? "ปิดขาย"
                                                  : l.active
                                                    ? "เปิดขาย"
                                                    : ""}
                                        </td>
                                        <td className="py-1 text-muted-foreground" data-label="เหตุผล">{l.reason}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </details>
        </section>
    );
}
