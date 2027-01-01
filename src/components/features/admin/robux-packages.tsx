"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

import { saveRobuxPackages } from "@/app/actions/robux";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { ASSUMED_COST, robuxRates, SEND_FEE } from "@/lib/robux-rates";
import { formatTHB } from "@/lib/validators/money";

type Pack = { robux: number; price_satang: number; cost_satang: number; agent_satang: number | null; active: boolean };
type Row = { id: number; robux: string; price: string; cost: string; agent: string; active: boolean };

/** เรทเริ่มต้นจากทุนต่อ 1 Robux → แถวในตาราง (ยังไม่บันทึก) */
const rateRows = (cost: number, from = 0): Row[] =>
    robuxRates(cost).map((r, i) => ({ id: from + i, robux: String(r.robux), price: String(r.price), cost: String(r.cost), agent: String(r.agent), active: true }));

const satang = (baht: string) => Math.round(Number(baht) * 100);

/** ตารางแพ็กเกจ Robux (หลังบ้าน /admin/robux) → saveRobuxPackages → API PUT /admin/robux/packages (บันทึกทั้งตาราง) */
export function RobuxPackages({ packages, categoryId, categories }: {
    packages: Pack[];
    categoryId: string | null;
    categories: { id: string; name: string }[];
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [category, setCategory] = useState(categoryId ?? categories[0]?.id ?? "");
    const [nextId, setNextId] = useState(100);
    const [unitCost, setUnitCost] = useState(String(ASSUMED_COST));
    const [rows, setRows] = useState<Row[]>(() =>
        packages.length
            ? packages.map((p, id) => ({ id, robux: String(p.robux), price: String(p.price_satang / 100), cost: String(p.cost_satang / 100), agent: p.agent_satang === null ? "" : String(p.agent_satang / 100), active: p.active }))
            : rateRows(ASSUMED_COST));
    const change = (id: number, value: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...value } : r)));

    async function recalculate() {
        const cost = Number(unitCost);
        if (!(cost > 0 && cost <= 10)) return toast.error("ใส่ทุนต่อ 1 Robux เป็นบาท เช่น 0.31");
        if (!(await confirm({ title: "คิดเรทใหม่ทั้งตาราง?", description: "แทนที่ราคาในตารางนี้ทั้งหมด ยังไม่มีผลกับหน้าร้านจนกว่าจะกดบันทึกแพ็กเกจ", confirmText: "คิดเรทใหม่" }))) return;
        setRows(rateRows(cost, nextId));
        setNextId(nextId + 100);
    }

    function save(event: FormEvent) {
        event.preventDefault();
        start(async () => {
            const result = await saveRobuxPackages({
                category_id: category || undefined,
                packages: rows.map((r) => ({ robux: Number(r.robux), price_satang: satang(r.price), cost_satang: satang(r.cost), agent_satang: r.agent ? satang(r.agent) : null, active: r.active })),
            });
            if (toast.result(result, "บันทึกแพ็กเกจแล้ว")) router.refresh();
        });
    }

    return (
        <form onSubmit={save} className="space-y-3">
            <div className="max-w-xs space-y-1.5">
                <Label htmlFor="robux-category">หมวดหมู่สินค้า</Label>
                <select id="robux-category" required value={category} onChange={(e) => setCategory(e.target.value)}
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </div>
            <div className="space-y-2 rounded-xl bg-muted/50 p-3">
                <div className="flex flex-wrap items-end gap-3">
                    <div className="space-y-1">
                        <Label htmlFor="robux-unit-cost" className="text-xs">ทุนต่อ 1 Robux (บาท)</Label>
                        <Input id="robux-unit-cost" type="number" min={0.01} max={10} step={0.0001} value={unitCost}
                            onChange={(e) => setUnitCost(e.target.value)} className="w-36" />
                    </div>
                    <Button type="button" variant="outline" disabled={pending} onClick={recalculate}>คิดเรทใหม่ทั้งตาราง</Button>
                </div>
                <p className="text-xs text-muted-foreground">
                    ทุนเริ่มต้นเป็นค่าสมมติจากใบราคาตัวอย่าง เรท 3.2 (32 Robux = 10 บาท) ใส่ทุนที่ร้านซื้อจริง แล้วระบบคิดราคาปลีก ราคาส่ง และกำไรให้ (รวมค่าส่ง FluxGate {SEND_FEE} บาทต่อรายการ)
                </p>
                {!packages.length && <p className="text-sm text-warning">เรทด้านล่างยังไม่ได้บันทึก ตรวจทุนแล้วกดบันทึกแพ็กเกจ</p>}
            </div>
            <ul className="divide-y divide-border">
                {rows.map((r, n) => {
                    const profit = r.price && r.cost ? satang(r.price) - satang(r.cost) : null;
                    const agentProfit = r.agent && r.cost ? satang(r.agent) - satang(r.cost) : null;
                    const bad = (profit ?? 0) < 0 || (agentProfit ?? 0) < 0 || (r.agent !== "" && satang(r.agent) > satang(r.price));
                    const field = (name: "robux" | "price" | "cost" | "agent", label: string, props: React.ComponentProps<typeof Input>) => (
                        <div className="space-y-1">
                            <Label htmlFor={`robux-${name}-${r.id}`} className="text-xs">{label}</Label>
                            <Input id={`robux-${name}-${r.id}`} type="number" required value={r[name]}
                                onChange={(e) => change(r.id, { [name]: e.target.value })} {...props} />
                        </div>
                    );
                    return (
                        <li key={r.id} className="grid grid-cols-2 items-end gap-3 py-3 text-sm sm:grid-cols-[1fr_1fr_1fr_1fr_auto_auto]">
                            {field("robux", "จำนวน Robux", { min: 1, max: 5000, step: 1 })}
                            {field("cost", "ทุนรวมค่าส่ง (บาท)", { min: 0.01, step: 0.01 })}
                            {field("price", "ราคาปลีก (บาท)", { min: r.cost || 0.01, step: 0.01 })}
                            {field("agent", "ราคาส่ง (บาท)", { min: r.cost || 0.01, max: r.price || undefined, step: 0.01, required: false, placeholder: "ไม่มี" })}
                            <label className="flex h-10 items-center gap-2">
                                <input type="checkbox" className="size-4" checked={r.active} onChange={(e) => change(r.id, { active: e.target.checked })} />
                                เปิดขาย
                            </label>
                            <Button type="button" variant="ghost" size="icon" aria-label={`ลบแพ็กเกจแถวที่ ${n + 1}`} disabled={rows.length === 1}
                                onClick={() => setRows((all) => all.filter((x) => x.id !== r.id))}>
                                <Trash2 className="size-4" aria-hidden />
                            </Button>
                            {profit !== null && (
                                <p className={`col-span-full text-xs ${bad || profit === 0 ? "text-warning" : "text-muted-foreground"}`}>
                                    {bad ? "ราคาส่งและราคาปลีกต้องไม่ต่ำกว่าทุน และราคาส่งต้องไม่เกินราคาปลีก"
                                        : `กำไรขายปลีก ${formatTHB(profit)}${agentProfit === null ? "" : ` · กำไรขายส่ง ${formatTHB(agentProfit)}`} ต่อรายการ`}
                                </p>
                            )}
                        </li>
                    );
                })}
            </ul>
            <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={pending}>บันทึกแพ็กเกจ</Button>
                <Button type="button" variant="outline" disabled={pending || rows.length >= 50} onClick={() => {
                    setRows((all) => [...all, { id: nextId, robux: "", price: "", cost: "", agent: "", active: true }]);
                    setNextId(nextId + 1);
                }}>
                    <Plus className="size-4" aria-hidden /> เพิ่มแพ็กเกจ
                </Button>
            </div>
        </form>
    );
}
