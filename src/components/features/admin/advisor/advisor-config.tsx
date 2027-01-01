"use client";

import { useState, useTransition } from "react";

import { saveAdvisor } from "@/app/actions/advisor";
import { ADMIN_CARD } from "@/components/features/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import type { AdvisorConfig } from "@api/modules/advisor/advisor.math";

/** ค่าที่ใช้คิดราคาแนะนำ (store_settings key advisor) · ไม่เปลี่ยนราคาขายจริง */
export default function AdvisorConfigForm({
    config,
    vatRate,
    canEdit,
}: {
    config: AdvisorConfig;
    vatRate: number;
    canEdit: boolean;
}) {
    const [draft, setDraft] = useState({
        wholesale: String(config.wholesale_profit_satang / 100),
        retail: String(config.retail_profit_satang / 100),
        sell: String(config.sell_percent),
        days: String(config.cover_days),
    });
    const [pending, start] = useTransition();
    const fields = [
        { key: "wholesale", label: "กำไรขายส่งต่อจอ (บาท)", min: 0, max: 100000, step: "0.01" },
        { key: "retail", label: "กำไรขายปลีกต่อจอ (บาท)", min: 0, max: 100000, step: "0.01" },
        { key: "sell", label: "ปกติขายได้กี่ % ของจอ", min: 10, max: 100, step: "1", hint: "ใช้กับตัวที่ยังไม่มีประวัติพอ เช่น 5 จอขายได้ 4 = 80" },
        { key: "days", label: "อยากมีของพร้อมส่งกี่วัน", min: 1, max: 60, step: "1" },
    ] as const;

    return (
        <form
            className={`${ADMIN_CARD} space-y-3 p-5`}
            onSubmit={(event) => {
                event.preventDefault();
                start(async () => {
                    toast.result(
                        await saveAdvisor({
                            wholesale_profit_satang: Math.round(Number(draft.wholesale) * 100),
                            retail_profit_satang: Math.round(Number(draft.retail) * 100),
                            sell_percent: Number(draft.sell),
                            cover_days: Number(draft.days),
                        }),
                        "บันทึกแล้ว คิดราคาใหม่ให้แล้ว",
                    );
                });
            }}
        >
            <h2 className="text-lg font-semibold">ค่าที่ใช้คิดราคา</h2>
            <fieldset disabled={!canEdit || pending} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
                {fields.map((f) => (
                    <label key={f.key} className="block text-sm">
                        {f.label}
                        <Input
                            className="mt-1"
                            type="number"
                            inputMode="decimal"
                            required
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={draft[f.key]}
                            onChange={(event) => setDraft({ ...draft, [f.key]: event.target.value })}
                        />
                        {"hint" in f && <span className="mt-1 block text-xs text-muted-foreground">{f.hint}</span>}
                    </label>
                ))}
            </fieldset>
            {canEdit && (
                <Button type="submit" size="sm" variant="soft" loading={pending}>
                    บันทึก
                </Button>
            )}
            <p className="text-xs text-muted-foreground">
                {vatRate > 0 ? `ราคาที่แสดงรวม VAT ${vatRate}% แล้ว` : "ร้านไม่ได้ตั้งค่าว่าจด VAT จึงไม่บวก VAT"} ·
                ยังไม่รวมค่าธรรมเนียมรับเงิน ส่วนลด VIP และคูปอง
            </p>
        </form>
    );
}
