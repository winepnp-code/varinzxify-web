"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

import { saveDiscordTiers } from "@/app/actions/discord-gifts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import type { discordGiftApi } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators";

type Tier = Awaited<ReturnType<typeof discordGiftApi.admin>>["tiers"][number];
type Draft = { price: string; active: boolean };

const keyOf = (tier: Tier) => `${tier.scope}:${tier.reference_satang}`;
const baht = (satang: number | null) => (satang === null ? "" : String(satang / 100));
const toSatang = (price: string) => (price.trim() ? Math.round(Number(price) * 100) : null);

/** ตารางราคาขายตามระดับราคา Discord (ชิ้นเดี่ยว/บันเดิล) → action saveDiscordTiers → API PUT /admin/discord-gifts/tiers */
export function DiscordTierEditor({ tiers }: { tiers: Tier[] }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [draft, setDraft] = useState<Record<string, Draft>>(() =>
        Object.fromEntries(tiers.map((tier) => [keyOf(tier), { price: baht(tier.sale_satang), active: tier.active }])));
    const change = (key: string, value: Partial<Draft>) => setDraft((all) => ({ ...all, [key]: { ...all[key]!, ...value } }));

    /** ล้างราคาที่ตั้งเองทุกระดับ (ยังไม่บันทึก) → ใช้ราคาอัตโนมัติจาก discord_gift_auto_price() · ไม่แตะสวิตช์เปิดขาย */
    const useAuto = () => setDraft((all) => Object.fromEntries(Object.entries(all).map(([key, row]) => [key, { ...row, price: "" }])));

    const save = (event: FormEvent) => {
        event.preventDefault();
        start(async () => {
            const result = await saveDiscordTiers(tiers.map((tier) => {
                const row = draft[keyOf(tier)]!;
                return { scope: tier.scope, reference_satang: tier.reference_satang, sale_satang: toSatang(row.price), active: row.active };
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
                            const own = toSatang(row.price);
                            const profit = (own ?? tier.auto_satang) - tier.cost_satang;
                            const label = `${scope === "single" ? "ชิ้นเดี่ยว" : "บันเดิล"} ${tier.reference_satang / 100} บาท`;
                            return (
                                <li key={key} className="grid grid-cols-2 items-center gap-2 py-2 text-sm sm:grid-cols-[1.4fr_8rem_1fr_auto]">
                                    <span>
                                        <span className="block font-medium">ราคา Discord {formatTHB(tier.reference_satang)}</span>
                                        <span className="text-xs text-muted-foreground">ทุน {formatTHB(tier.cost_satang)} · {tier.items.toLocaleString("th-TH")} ชิ้น</span>
                                    </span>
                                    <Input type="number" min={tier.cost_satang / 100} max={1_000_000} step="0.01" value={row.price}
                                        placeholder={baht(tier.auto_satang)}
                                        aria-label={`ราคาขาย ${label}`} className="h-10" onChange={(event) => change(key, { price: event.target.value })} />
                                    <span className={profit <= 0 ? "text-warning" : "text-muted-foreground"}>
                                        {own === null ? "อัตโนมัติ" : "ตั้งเอง"} · {profit < 0 ? "ต่ำกว่าทุน" : profit === 0 ? "ไม่มีกำไร" : `กำไร ${formatTHB(profit)}`}
                                    </span>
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
            <p className="text-xs text-muted-foreground">เว้นว่าง = ราคาอัตโนมัติ (ตัวเลขจางในช่อง) เปลี่ยนตามราคาส่งของ Nethinat เอง: ใช้ราคาแนะนำถ้ากำไรถึง 39 บาท ไม่ถึงคิดทุนบวก 15% อย่างน้อย 39 บาท ลงท้ายด้วย 9 · ราคาที่ตั้งเองจะไม่ถูกเปลี่ยน</p>
        </form>
    );
}
