"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

import { saveDiscordTiers } from "@/app/actions/discord-gifts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import type { discordGiftApi } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";

type Tier = Awaited<ReturnType<typeof discordGiftApi.admin>>["tiers"][number];
type Draft = { price: string; reseller: string; active: boolean };

const keyOf = (tier: Tier) => `${tier.scope}:${tier.reference_satang}`;
const baht = (satang: number | null) => (satang === null ? "" : String(satang / 100));
const toSatang = (price: string) => (price.trim() ? Math.round(Number(price) * 100) : null);

/** ช่องราคา 1 ช่อง + กำไรต่อชิ้น · เว้นว่าง = ราคาอัตโนมัติ */
function PriceField({ label, name, value, auto, cost, price, onChange }: {
    label: string; name: string; value: string; auto: number; cost: number; price: number; onChange: (value: string) => void;
}) {
    const profit = price - cost;
    return (
        <div className="space-y-1">
            <div className="flex items-center gap-2">
                <span className="w-8 shrink-0 text-muted-foreground" aria-hidden="true">{label}</span>
                <Input type="number" min={cost / 100} max={1_000_000} step="0.01" value={value} placeholder={baht(auto)}
                    aria-label={name} className="h-10" onChange={(event) => onChange(event.target.value)} />
            </div>
            <span className={`block pl-10 text-xs ${profit <= 0 ? "text-warning" : "text-muted-foreground"}`}>
                {value.trim() ? "ตั้งเอง" : "อัตโนมัติ"} · {profit < 0 ? "ต่ำกว่าทุน" : profit === 0 ? "ไม่มีกำไร" : `กำไร ${formatTHB(profit)}`}
            </span>
        </div>
    );
}

/** ตารางราคาขายตามระดับราคา Discord (ชิ้นเดี่ยว/บันเดิล) → action saveDiscordTiers → API PUT /admin/discord-gifts/tiers */
export function DiscordTierEditor({ tiers }: { tiers: Tier[] }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [draft, setDraft] = useState<Record<string, Draft>>(() =>
        Object.fromEntries(tiers.map((tier) => [keyOf(tier), { price: baht(tier.sale_satang), reseller: baht(tier.reseller_satang), active: tier.active }])));
    const change = (key: string, value: Partial<Draft>) => setDraft((all) => ({ ...all, [key]: { ...all[key]!, ...value } }));

    /** ล้างราคาที่ตั้งเองทุกระดับ (ยังไม่บันทึก) → ใช้ราคาปลีก/ส่งอัตโนมัติจากฐานข้อมูล · ไม่แตะสวิตช์เปิดขาย */
    const useAuto = () => setDraft((all) => Object.fromEntries(Object.entries(all).map(([key, row]) => [key, { ...row, price: "", reseller: "" }])));

    const save = (event: FormEvent) => {
        event.preventDefault();
        start(async () => {
            const result = await saveDiscordTiers(tiers.map((tier) => {
                const row = draft[keyOf(tier)]!;
                return { scope: tier.scope, reference_satang: tier.reference_satang, sale_satang: toSatang(row.price), reseller_satang: toSatang(row.reseller), active: row.active };
            }));
            if (toast.result(result, "บันทึกราคาแล้ว")) router.refresh();
        });
    };

    return (
        <form onSubmit={save} className="space-y-4">
            {(["single", "bundle"] as const).map((scope) => (
                <fieldset key={scope} className="space-y-2">
                    <legend className="font-medium">{scope === "single" ? "ชิ้นเดี่ยว (กรอบ เอฟเฟกต์ ป้ายชื่อ กรอบนอก)" : "ชุดบันเดิล"}</legend>
                    <ul className="divide-y divide-border">
                        {tiers.filter((tier) => tier.scope === scope).map((tier) => {
                            const key = keyOf(tier);
                            const row = draft[key]!;
                            const retail = toSatang(row.price) ?? tier.auto_satang;
                            // ราคาส่งไม่แพงกว่าราคาปลีก (ตรงกับ discord_gift_price ในฐานข้อมูล)
                            const wholesale = Math.min(retail, toSatang(row.reseller) ?? tier.auto_reseller_satang);
                            const label = `${scope === "single" ? "ชิ้นเดี่ยว" : "บันเดิล"} ${tier.reference_satang / 100} บาท`;
                            return (
                                <li key={key} className="grid grid-cols-2 items-center gap-2 py-2 text-sm sm:grid-cols-[1.4fr_1fr_1fr_auto]">
                                    <span>
                                        <span className="block font-medium">ราคา Discord {formatTHB(tier.reference_satang)}</span>
                                        <span className="text-xs text-muted-foreground">ทุน {formatTHB(tier.cost_satang)} · {tier.items.toLocaleString("th-TH")} ชิ้น</span>
                                    </span>
                                    <PriceField label="ปลีก" name={`ราคาปลีก ${label}`} value={row.price} auto={tier.auto_satang} cost={tier.cost_satang}
                                        price={retail} onChange={(price) => change(key, { price })} />
                                    <PriceField label="ส่ง" name={`ราคาส่ง ${label}`} value={row.reseller} auto={tier.auto_reseller_satang} cost={tier.cost_satang}
                                        price={wholesale} onChange={(reseller) => change(key, { reseller })} />
                                    <label className="flex items-center gap-2">
                                        <input type="checkbox" className="size-4" checked={row.active} aria-label={`เปิดขาย ${label}`}
                                            onChange={(event) => change(key, { active: event.target.checked })} />เปิดขาย
                                    </label>
                                </li>
                            );
                        })}
                    </ul>
                </fieldset>
            ))}
            <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={pending}>บันทึกราคาทั้งหมด</Button>
                <Button type="button" variant="outline" disabled={pending} onClick={useAuto}>ใช้ราคาอัตโนมัติทั้งหมด</Button>
            </div>
            <p className="text-xs text-muted-foreground">เว้นว่าง = ราคาอัตโนมัติ (ตัวเลขจางในช่อง) เปลี่ยนตามทุนจาก Nethinat เอง: ปลีกบวก 15% อย่างน้อย 24 บาท · ส่งบวก 6% อย่างน้อย 10 บาท · ราคาส่งเห็นเฉพาะสมาชิกที่ตั้งเป็นตัวแทน · ราคาที่ตั้งเองจะไม่ถูกเปลี่ยน</p>
        </form>
    );
}
