"use client";

import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { fontCentralPricesSave } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

/**
 * ฟอร์มราคากลาง (หน้า app/admin/fonts/prices): ทุกประเภทใบอนุญาตในตารางเดียว กดบันทึกครั้งเดียว
 *   บันทึก → API PUT /admin/fonts/central/prices (varinzxify-api/src/modules/fonts/font.prices.ts)
 *   ราคาตัวแทนว่าง = ตัวแทนจ่ายราคาปลีก · ช่องราคาว่าง = ยังไม่ขายประเภทนั้น · ราคาเต็มไม่บังคับ (ต้องมากกว่าราคากลาง จึงแสดงขีดฆ่า)
 */
export type CentralPriceRow = {
    code: string;
    name: string;
    emoji: string | null;
    recommended: boolean;
    default_price_satang: number | null;
    default_original_satang: number | null;
    /** ไม่มีช่องนี้ = ฐานข้อมูลยังไม่ได้อัปเดต → ไม่แสดงช่องราคาตัวแทน */
    default_reseller_satang?: number | null;
};

// บาท ↔ สตางค์ (API เก็บเป็นสตางค์)
const toBaht = (satang: number | null) => (satang ? String(satang / 100) : "");
const toSatang = (baht: string) => (baht.trim() ? Math.round(Number(baht) * 100) : null);

export default function CentralPrices({ rows }: { rows: CentralPriceRow[] }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [form, setForm] = useState(() =>
        Object.fromEntries(
            rows.map((r) => [
                r.code,
                {
                    price: toBaht(r.default_price_satang),
                    original: toBaht(r.default_original_satang),
                    agent: toBaht(r.default_reseller_satang ?? null),
                },
            ]),
        ),
    );
    const hasAgent = rows.some((r) => r.default_reseller_satang !== undefined);
    const columns = hasAgent
        ? "sm:grid-cols-[minmax(0,1fr)_8rem_8rem_8rem]"
        : "sm:grid-cols-[minmax(0,1fr)_9rem_9rem]";
    const set = (code: string, patch: Partial<{ price: string; original: string; agent: string }>) =>
        setForm((all) => ({ ...all, [code]: { ...all[code]!, ...patch } }));

    function save() {
        for (const r of rows) {
            const f = form[r.code]!;
            if (f.price && !(Number(f.price) > 0)) return void toast.error(`ราคากลางของ ${r.name} ต้องมากกว่า 0`);
            if (f.original && !f.price) return void toast.error(`ใส่ราคากลางของ ${r.name} ก่อนราคาเต็ม`);
            if (f.original && !(Number(f.original) > Number(f.price)))
                return void toast.error(`ราคาเต็มของ ${r.name} ต้องมากกว่าราคากลาง`);
            if (f.agent && !(Number(f.agent) > 0 && Number(f.agent) <= Number(f.price)))
                return void toast.error(`ราคาตัวแทนของ ${r.name} ต้องมากกว่า 0 และไม่เกินราคากลาง`);
        }
        const prices = rows.map((r) => ({
            code: r.code,
            default_price_satang: toSatang(form[r.code]!.price),
            default_original_satang: toSatang(form[r.code]!.original),
            ...(hasAgent ? { default_reseller_satang: toSatang(form[r.code]!.agent) } : {}),
        }));
        start(async () => {
            const res = await fontCentralPricesSave({ prices });
            if (!res.ok) return void toast.error(res.message);
            const changed = res.data.updated + res.data.created;
            toast.success("บันทึกราคากลางแล้ว", {
                description: changed ? `อัปเดตราคาฟอนต์ให้แล้ว ${changed} รายการ` : "ฟอนต์ทั้งหมดใช้ราคานี้อยู่แล้ว",
            });
            router.replace("/admin/fonts");
        });
    }

    if (!rows.length)
        return (
            <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
                ยังไม่มีประเภทใบอนุญาตที่เปิดใช้ — เพิ่มที่แท็บ «ประเภทใบอนุญาต» ก่อน
            </p>
        );

    return (
        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
            <div className={cn("hidden gap-3 px-3 text-xs font-medium text-muted-foreground sm:grid", columns)}>
                <span>ประเภทใบอนุญาต</span>
                <span>ราคากลาง (บาท)</span>
                <span>ราคาเต็ม (บาท) ไม่บังคับ</span>
                {hasAgent && <span>ราคาตัวแทน (บาท)</span>}
            </div>
            <ul className="flex flex-col gap-2">
                {rows.map((r) => {
                    const f = form[r.code]!;
                    return (
                        <li
                            key={r.code}
                            className={cn(
                                "grid items-center gap-3 rounded-xl border p-3",
                                columns,
                                f.price ? "border-primary/40 bg-primary/5" : "border-border",
                            )}
                        >
                            <span className="min-w-0">
                                <span className="block text-sm font-medium">
                                    {r.emoji ? `${r.emoji} ` : ""}
                                    {r.name}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    รหัส {r.code}
                                    {r.recommended ? " · แนะนำ" : ""}
                                    {!f.price && " · ว่าง = ยังไม่ขายประเภทนี้"}
                                </span>
                            </span>
                            <Input
                                type="number"
                                inputMode="decimal"
                                min={1}
                                step="0.01"
                                aria-label={`ราคากลาง ${r.name}`}
                                placeholder="ราคากลาง ฿"
                                value={f.price}
                                onChange={(e) => set(r.code, { price: e.target.value })}
                            />
                            <Input
                                type="number"
                                inputMode="decimal"
                                min={1}
                                step="0.01"
                                aria-label={`ราคาเต็ม ${r.name}`}
                                placeholder="ราคาเต็ม ฿"
                                value={f.original}
                                onChange={(e) => set(r.code, { original: e.target.value })}
                            />
                            {hasAgent && (
                                <Input
                                    type="number"
                                    inputMode="decimal"
                                    min={1}
                                    step="0.01"
                                    aria-label={`ราคาตัวแทน ${r.name}`}
                                    placeholder="ราคาตัวแทน ฿"
                                    value={f.agent}
                                    onChange={(e) => set(r.code, { agent: e.target.value })}
                                />
                            )}
                        </li>
                    );
                })}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                    บันทึกแล้วฟอนต์ทุกตัวที่ใช้ราคากลางเปลี่ยนราคาทันที · ฟอนต์ที่ติ๊ก «ตั้งราคาเอง» ไม่เปลี่ยน
                    {hasAgent && " · ราคาตัวแทนว่าง = ตัวแทนจ่ายราคาปลีก"}
                </p>
                <Button onClick={save} loading={pending}>
                    <Save aria-hidden="true" />
                    บันทึกราคากลาง
                </Button>
            </div>
        </section>
    );
}
