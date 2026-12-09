"use client";

import { ArrowDown, ArrowUp, Copy, GripVertical, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { copyPremiumProduct, savePremiumVariantSetup } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import { move, type TemplateField } from "@/lib/premium";

interface Rule {
    id: string;
    title: string;
    phase: string;
    active: boolean;
    version: number;
    body?: string;
}

const PHASE: Record<string, string> = { before: "ก่อนซื้อ", after: "หลังซื้อ", both: "ทั้งสองช่วง" };

/**
 * ผูกแพ็กเกจกับแม่แบบฟอร์ม + กฎหลายชุด (ลากเรียงลำดับ) + วิธีนับวันหมดอายุ
 * → API PUT /admin/premium/variants/:id/setup · คลังกฎแก้ที่ /admin/r/rule_sets
 * กฎถูกสำเนาลงออเดอร์ตอนซื้อ แก้ภายหลังไม่กระทบออเดอร์เก่า
 */
export default function VariantSetup({
    variantId,
    productId,
    productName,
    variantName,
    setup,
    templates,
    rules,
    selectedRules,
}: {
    variantId: string;
    productId: string;
    productName: string;
    variantName: string;
    setup: { form_template_id: string | null; rule_set_ids: string[]; expiry_mode: string; claim_days: number | null };
    templates: { id: string; name: string; fields: TemplateField[] }[];
    rules: Rule[];
    selectedRules: Rule[];
}) {
    const router = useRouter();
    const [tpl, setTpl] = useState(setup.form_template_id ?? "");
    const [ids, setIds] = useState<string[]>(setup.rule_set_ids ?? []);
    const [mode, setMode] = useState(setup.expiry_mode ?? "none");
    const [claim, setClaim] = useState(setup.claim_days?.toString() ?? "");
    const [drag, setDrag] = useState<number | null>(null);
    const [pending, start] = useTransition();
    const byId = new Map(
        [...rules, ...selectedRules].map((r) => [r.id, { ...rules.find((x) => x.id === r.id), ...r }]),
    );
    const chosen = ids.map((id) => byId.get(id)).filter(Boolean) as Rule[];
    const template = templates.find((t) => t.id === tpl);

    function save() {
        start(async () => {
            const res = await savePremiumVariantSetup(variantId, {
                form_template_id: tpl || null,
                rule_set_ids: ids,
                expiry_mode: mode,
                claim_days: claim ? Number(claim) : null,
            });
            toast.result(res, "บันทึกการตั้งค่าแพ็กเกจแล้ว");
            if (res.ok) router.refresh();
        });
    }

    async function copyProduct() {
        if (
            !(await confirm({
                title: `คัดลอกสินค้า "${productName}"?`,
                description: "ได้สินค้าใหม่สถานะร่าง พร้อมแพ็กเกจ ราคา แม่แบบ และกฎ (ไม่คัดลอกสต๊อกและรูป)",
            }))
        )
            return;
        start(async () => {
            const res = await copyPremiumProduct(productId);
            toast.result(res, "คัดลอกสินค้าแล้ว");
            if (res.ok) router.push(`/admin/products/${res.data.id}`);
        });
    }

    return (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
            <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
                <p className="font-medium">
                    {productName} · {variantName}
                </p>
                <label className="flex flex-col gap-1 text-sm">
                    แม่แบบฟอร์ม (ว่าง = ขายแบบตะกร้าปกติ)
                    <select
                        className="h-11 rounded-xl border border-input bg-card px-3"
                        value={tpl}
                        onChange={(e) => setTpl(e.target.value)}
                    >
                        <option value="">— ไม่ใช้ระบบแอปพรีเมียม —</option>
                        {templates.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.name}
                            </option>
                        ))}
                    </select>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm">
                        วันหมดอายุของลูกค้า
                        <select
                            className="h-11 rounded-xl border border-input bg-card px-3"
                            value={mode}
                            onChange={(e) => setMode(e.target.value)}
                        >
                            <option value="none">ไม่แสดง</option>
                            <option value="fixed">ตามวันหมดอายุของบัญชี (ช่องหมดอายุในสต๊อก)</option>
                            <option value="from_paid">นับจากวันที่ซื้อ + ระยะเวลาแพ็กเกจ</option>
                        </select>
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                        แจ้งเคลมได้กี่วัน (ว่าง = ไม่แสดง)
                        <Input
                            type="number"
                            min={0}
                            max={365}
                            value={claim}
                            onChange={(e) => setClaim(e.target.value)}
                        />
                    </label>
                </div>

                <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1 text-sm">
                        กฎและวิธีใช้งาน (ลากเรียงลำดับ) ·{" "}
                        <Link href="/admin/r/rule_sets" className="text-primary hover:underline">
                            จัดการคลังกฎ
                        </Link>
                    </legend>
                    <ol className="flex flex-col gap-1">
                        {chosen.map((r, i) => (
                            <li
                                key={r.id}
                                draggable
                                onDragStart={() => setDrag(i)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => {
                                    if (drag !== null) setIds((s) => move(s, drag, i));
                                    setDrag(null);
                                }}
                                className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm"
                            >
                                <GripVertical className="size-4 cursor-grab text-muted-foreground" aria-hidden="true" />
                                <span className="flex-1">
                                    {i + 1}. {r.title}{" "}
                                    <span className="text-xs text-muted-foreground">
                                        ({PHASE[r.phase]} · v{r.version})
                                    </span>
                                </span>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label="เลื่อนขึ้น"
                                    onClick={() => setIds((s) => move(s, i, i - 1))}
                                >
                                    <ArrowUp aria-hidden="true" />
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label="เลื่อนลง"
                                    onClick={() => setIds((s) => move(s, i, i + 1))}
                                >
                                    <ArrowDown aria-hidden="true" />
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label={`เอา ${r.title} ออก`}
                                    onClick={() => setIds((s) => s.filter((x) => x !== r.id))}
                                >
                                    <X aria-hidden="true" />
                                </Button>
                            </li>
                        ))}
                    </ol>
                    <select
                        aria-label="เพิ่มกฎ"
                        className="h-9 w-fit rounded-full border border-input bg-card px-3 text-sm"
                        value=""
                        onChange={(e) => e.target.value && setIds((s) => [...s, e.target.value])}
                    >
                        <option value="">+ เพิ่มกฎจากคลัง…</option>
                        {rules
                            .filter((r) => r.active && !ids.includes(r.id))
                            .map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.title} ({PHASE[r.phase]})
                                </option>
                            ))}
                    </select>
                </fieldset>

                <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="ghost" onClick={() => void copyProduct()} disabled={pending}>
                        <Copy aria-hidden="true" /> คัดลอกสินค้านี้
                    </Button>
                    <span className="ms-auto" />
                    <Button size="sm" loading={pending} onClick={save}>
                        บันทึกการตั้งค่า
                    </Button>
                </div>
            </div>

            {/* ตัวอย่างรวม: สิ่งที่ลูกค้าเห็นก่อนซื้อ และหลังซื้อ */}
            <aside className="flex flex-col gap-3 text-sm">
                <section className="rounded-xl border border-border bg-card p-4">
                    <h3 className="mb-2 font-medium">ก่อนซื้อ (หน้าสินค้า)</h3>
                    {template?.fields
                        .filter((f) => f.audience === "buyer")
                        .map((f) => (
                            <p key={f.key}>• ลูกค้ากรอก: {f.label}</p>
                        ))}
                    {chosen
                        .filter((r) => r.phase !== "after")
                        .map((r) => (
                            <p key={r.id}>📋 {r.title}</p>
                        ))}
                </section>
                <section className="rounded-xl bg-pastel-mint/60 p-4">
                    <h3 className="mb-2 font-medium">หลังซื้อ (การ์ดส่งมอบ)</h3>
                    {template ? (
                        <p>
                            ได้รับ:{" "}
                            {template.fields
                                .filter((f) => f.audience === "stock" && f.deliver)
                                .map((f) => f.label)
                                .join(" · ")}
                        </p>
                    ) : (
                        <p className="text-muted-foreground">ยังไม่เลือกแม่แบบ</p>
                    )}
                    {chosen
                        .filter((r) => r.phase !== "before")
                        .map((r) => (
                            <p key={r.id}>📋 {r.title}</p>
                        ))}
                    {claim && <p>แจ้งเคลมได้ {claim} วันหลังซื้อ</p>}
                </section>
            </aside>
        </div>
    );
}
