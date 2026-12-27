"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

import { saveRobuxPackages } from "@/app/actions/robux";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators";

type Pack = { robux: number; price_satang: number; cost_satang: number; active: boolean };
type Row = { id: number; robux: string; price: string; cost: string; active: boolean };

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
    const [nextId, setNextId] = useState(packages.length + 1);
    const [rows, setRows] = useState<Row[]>(() =>
        packages.length
            ? packages.map((p, id) => ({ id, robux: String(p.robux), price: String(p.price_satang / 100), cost: String(p.cost_satang / 100), active: p.active }))
            : [{ id: 0, robux: "", price: "", cost: "", active: true }]);
    const change = (id: number, value: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...value } : r)));

    function save(event: FormEvent) {
        event.preventDefault();
        start(async () => {
            const result = await saveRobuxPackages({
                category_id: category || undefined,
                packages: rows.map((r) => ({ robux: Number(r.robux), price_satang: satang(r.price), cost_satang: satang(r.cost), active: r.active })),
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
            <ul className="divide-y divide-border">
                {rows.map((r, n) => {
                    const profit = r.price && r.cost ? satang(r.price) - satang(r.cost) : null;
                    const field = (name: "robux" | "price" | "cost", label: string, props: React.ComponentProps<typeof Input>) => (
                        <div className="space-y-1">
                            <Label htmlFor={`robux-${name}-${r.id}`} className="text-xs">{label}</Label>
                            <Input id={`robux-${name}-${r.id}`} type="number" required value={r[name]}
                                onChange={(e) => change(r.id, { [name]: e.target.value })} {...props} />
                        </div>
                    );
                    return (
                        <li key={r.id} className="grid grid-cols-2 items-end gap-3 py-3 text-sm sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
                            {field("robux", "จำนวน Robux", { min: 1, max: 5000, step: 1 })}
                            {field("cost", "ทุนรวมค่าส่ง (บาท)", { min: 0.01, step: 0.01 })}
                            <div>
                                {field("price", "ราคาขาย (บาท)", { min: r.cost || 0.01, step: 0.01 })}
                            </div>
                            <label className="flex h-10 items-center gap-2">
                                <input type="checkbox" className="size-4" checked={r.active} onChange={(e) => change(r.id, { active: e.target.checked })} />
                                เปิดขาย
                            </label>
                            <Button type="button" variant="ghost" size="icon" aria-label={`ลบแพ็กเกจแถวที่ ${n + 1}`} disabled={rows.length === 1}
                                onClick={() => setRows((all) => all.filter((x) => x.id !== r.id))}>
                                <Trash2 className="size-4" aria-hidden />
                            </Button>
                            {profit !== null && (
                                <p className={`col-span-full text-xs ${profit <= 0 ? "text-warning" : "text-muted-foreground"}`}>
                                    {profit < 0 ? "ราคาขายต่ำกว่าทุน บันทึกไม่ได้" : `กำไร ${formatTHB(profit)} ต่อรายการ`}
                                </p>
                            )}
                        </li>
                    );
                })}
            </ul>
            <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={pending}>บันทึกแพ็กเกจ</Button>
                <Button type="button" variant="outline" disabled={pending || rows.length >= 50} onClick={() => {
                    setRows((all) => [...all, { id: nextId, robux: "", price: "", cost: "", active: true }]);
                    setNextId(nextId + 1);
                }}>
                    <Plus className="size-4" aria-hidden /> เพิ่มแพ็กเกจ
                </Button>
            </div>
        </form>
    );
}
