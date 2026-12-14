"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { savePremiumVariantSetup } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import type { premiumApi } from "@/lib/api/endpoints";

type Setup = Awaited<ReturnType<typeof premiumApi.variantSetup>>;

// รหัสเดียวกับแม่แบบและชุดกฎใน migration 20270105001400_premium_stock_presets
const presets: Record<string, { rules: string[]; replacementLimit: number | null }> = {
    "b8a44000-0000-4000-8000-000000000001": { rules: ["b8a44100-0000-4000-8000-000000000001"], replacementLimit: null },
    "b8a44000-0000-4000-8000-000000000002": { rules: ["b8a44100-0000-4000-8000-000000000002"], replacementLimit: null },
    "b8a44000-0000-4000-8000-000000000003": {
        rules: ["b8a44100-0000-4000-8000-000000000003", "b8a44100-0000-4000-8000-000000000004"],
        replacementLimit: 1,
    },
};

export default function StockDefaults({ setup, canEdit }: { setup: Setup; canEdit: boolean }) {
    const { variant, rules, templates } = setup;
    const active = rules.filter(rule => rule.active);
    const [template, setTemplate] = useState(variant.form_template_id ?? "");
    const [selected, setSelected] = useState<string[]>(setup.selected_rules.map(rule => rule.id));
    const [claimDays, setClaimDays] = useState(variant.claim_days?.toString() ?? "");
    const [pending, start] = useTransition();

    function move(index: number, direction: number) {
        const next = index + direction;
        if (next < 0 || next >= selected.length) return;
        const updated = [...selected];
        [updated[index], updated[next]] = [updated[next]!, updated[index]!];
        setSelected(updated);
    }

    if (!canEdit) return (
        <section className="mb-5 rounded-2xl border border-border bg-card p-4">
            <h2 className="font-semibold">กฎของแพ็กเกจ</h2>
            <p className="mt-1 text-sm text-muted-foreground">{setup.selected_rules.map(rule => rule.title).join(" · ") || "ยังไม่ได้เลือกชุดกฎ"}</p>
        </section>
    );

    return (
        <form className="mb-5 space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5" onSubmit={event => {
            event.preventDefault();
            start(async () => {
                const preset = presets[template];
                const result = await savePremiumVariantSetup(variant.id, {
                    form_template_id: template || null,
                    rule_set_ids: selected,
                    expiry_mode: preset ? "fixed" : variant.expiry_mode,
                    claim_days: claimDays === "" ? null : Number(claimDays),
                    claim_replacement_limit: preset ? preset.replacementLimit : variant.claim_replacement_limit,
                });
                toast.result(result, "บันทึกค่าเริ่มต้นของแพ็กเกจแล้ว");
            });
        }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">แม่แบบและกฎของแพ็กเกจ</h2>
                <div className="flex gap-3 text-sm text-primary">
                    <Link href="/admin/r/rule_sets" className="hover:underline">คลังกฎ</Link>
                    <Link href="/admin/r/rule_sets/new" className="hover:underline">สร้างชุดกฎ</Link>
                </div>
            </div>
            <label className="block space-y-1 text-sm font-medium">
                <span>แม่แบบฟอร์ม</span>
                <select className="h-11 w-full rounded-xl border border-input bg-card px-3" value={template} onChange={event => setTemplate(event.target.value)}>
                    <option value="">เลือกแม่แบบ</option>
                    {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
            </label>
            {presets[template] && <Button type="button" size="sm" variant="outline" onClick={() => {
                setSelected(presets[template]!.rules.filter(id => active.some(rule => rule.id === id)));
                if (presets[template]!.replacementLimit === null) setClaimDays("");
            }}>เลือกกฎที่มากับแม่แบบ</Button>}
            <fieldset className="space-y-2">
                <legend className="text-sm font-medium">ชุดกฎที่ใช้</legend>
                {active.map(rule => (
                    <label key={rule.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={selected.includes(rule.id)} onChange={event => {
                            const checked = event.target.checked;
                            setSelected(current => checked ? [...current, rule.id] : current.filter(id => id !== rule.id));
                        }} />
                        {rule.title}
                    </label>
                ))}
            </fieldset>
            {selected.length > 1 && <ol className="space-y-2 rounded-xl border border-border p-3 text-sm">
                {selected.map((id, index) => <li key={id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>{index + 1}. {active.find(rule => rule.id === id)?.title}</span>
                    <div className="flex gap-1">
                        <Button type="button" variant="ghost" size="sm" disabled={index === 0} onClick={() => move(index, -1)}>เลื่อนขึ้น</Button>
                        <Button type="button" variant="ghost" size="sm" disabled={index + 1 === selected.length} onClick={() => move(index, 1)}>เลื่อนลง</Button>
                    </div>
                </li>)}
            </ol>}
            <label className="block max-w-xs space-y-1 text-sm font-medium">
                <span>ระยะเคลม (วัน · เว้นว่างเมื่อไม่มีเคลม)</span>
                <Input type="number" min={1} max={365} value={claimDays} onChange={event => setClaimDays(event.target.value)} />
            </label>
            <Button type="submit" disabled={!template} loading={pending}>บันทึกเป็นค่าเริ่มต้นของแพ็กเกจ</Button>
        </form>
    );
}
