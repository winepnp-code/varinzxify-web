"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { removePairDeal, savePairDeal } from "@/app/actions/pair-deals";
import { PairTile } from "@/components/features/pair-deals/pair-tile";
import { Button } from "@/components/ui/button";
import { Input, SearchInput } from "@/components/ui/input";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { EmptyState } from "@/components/ui/states";
import type { pairDealApi } from "@/lib/api/endpoints";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";
import { pairOffer } from "@/lib/validators/pair-deal";

type Data = Awaited<ReturnType<typeof pairDealApi.admin>>;
type Deal = Data["deals"][number];
type Variant = Data["variants"][number];
type Form = {
    id: string | null;
    a: Variant | null;
    b: Variant | null;
    name: string;
    retail: string;
    agent: string;
    keep: string;
    ends: string;
    active: boolean;
};

const toSatang = (baht: string) => Math.round(Number(baht || 0) * 100);
const toBaht = (satang: number) => (satang ? String(satang / 100) : "");
/** วันจบเป็นสิ้นวันของเวลาไทย */
const endOfDay = (day: string) => (day ? `${day}T23:59:59+07:00` : null);
const thaiDay = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10) : "");

/** ราคา ต้นทุน กำไรของคู่ แยกปลีก/ตัวแทน · สูตรเดียวกับที่ฐานข้อมูลใช้ตัดเงิน (lib/validators/pair-deal.ts) */
function sides(a: Variant, b: Variant, retail: number, agent: number, minProfit: number) {
    const cost = a.cost_satang === null || b.cost_satang === null ? null : a.cost_satang + b.cost_satang;
    const one = (label: string, base: number, want: number) => ({ label, base, want, cost, ...pairOffer({ base, cost, want, minProfit }) });
    return [
        one("ลูกค้าปลีก", a.retail_satang + b.retail_satang, retail),
        one("ตัวแทน", a.agent_satang + b.agent_satang, agent),
    ];
}

/** หน้าจับคู่แอป (app/admin/pair-deals): กด + เลือก 2 แอป → ใส่ส่วนลด → เห็นกำไรที่เหลือก่อนบันทึก */
export default function PairManager({ deals, variants }: Data) {
    const router = useRouter();
    const [form, setForm] = useState<Form | null>(null);
    const [busy, start] = useTransition();
    const find = (id: string) => variants.find((v) => v.variant_id === id) ?? null;
    const blank: Form = { id: null, a: null, b: null, name: "", retail: "", agent: "", keep: "5", ends: "", active: true };
    const payload = (d: Deal, patch: Partial<Deal>) => {
        const { name, variant_a, variant_b, retail_off_satang, agent_off_satang, min_profit_satang, active, ends_at } = { ...d, ...patch };
        return { name, variant_a, variant_b, retail_off_satang, agent_off_satang, min_profit_satang, active, ends_at };
    };

    const toggle = (d: Deal) =>
        start(async () => {
            const res = await savePairDeal(d.id, payload(d, { active: !d.active }));
            if (toast.result(res, d.active ? "ปิดโปรคู่นี้แล้ว" : "เปิดโปรคู่นี้แล้ว")) router.refresh();
        });
    async function remove(d: Deal) {
        if (!(await confirm({ title: "ลบคู่นี้?", description: `${d.label_a} + ${d.label_b} · คำสั่งซื้อเดิมไม่หาย`, danger: true }))) return;
        start(async () => {
            if (toast.result(await removePairDeal(d.id), "ลบคู่นี้แล้ว")) router.refresh();
        });
    }

    return (
        <div className="flex flex-col gap-4">
            <Button className="self-start" onClick={() => setForm(blank)}>
                <Plus aria-hidden="true" /> จับคู่แอป
            </Button>
            {!deals.length && <EmptyState title="ยังไม่มีคู่" hint="กด «จับคู่แอป» แล้วเลือก 2 แอปที่อยากให้ซื้อด้วยกัน" />}
            <ul className="grid gap-4 xl:grid-cols-2">
                {deals.map((d) => {
                    const [a, b] = [find(d.variant_a), find(d.variant_b)];
                    const ended = Boolean(d.ends_at && Date.parse(d.ends_at) <= Date.now());
                    const stock = a && b ? Math.min(a.available, b.available) : 0;
                    const status = !d.active ? "ปิดอยู่" : ended ? "หมดเวลาแล้ว" : !a || !b ? "แอปปิดขายอยู่" : stock < 1 ? "ของไม่ครบคู่" : "กำลังขาย";
                    return (
                        <li key={d.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
                            <div className="flex items-center gap-3">
                                {a && <PairTile app={a} className="w-12 border border-border" />}
                                <Plus className="size-4 shrink-0 text-primary" aria-hidden="true" />
                                {b && <PairTile app={b} className="w-12 border border-border" />}
                                <div className="min-w-0 flex-1 text-sm">
                                    {d.name && <p className="font-medium text-primary">{d.name}</p>}
                                    <p className="truncate font-medium">{d.label_a}</p>
                                    <p className="truncate font-medium">{d.label_b}</p>
                                </div>
                                <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                                    status === "กำลังขาย" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                                    {status}
                                </span>
                            </div>
                            {a && b && <Profit rows={sides(a, b, d.retail_off_satang, d.agent_off_satang, d.min_profit_satang)} />}
                            <p className="text-sm text-muted-foreground">
                                ขายแล้ว {d.sold.orders} คำสั่งซื้อ · ยอดขาย {formatTHB(d.sold.amount)} · กำไร {formatTHB(d.sold.profit)}
                                {a && b && ` · เหลือครบคู่ ${stock} คู่`}
                                {d.ends_at && ` · ถึง ${new Date(d.ends_at).toLocaleDateString("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" })}`}
                            </p>
                            <div className="mt-auto flex flex-wrap gap-2">
                                <Button size="sm" variant="outline" disabled={busy || !a || !b} onClick={() => setForm({
                                    id: d.id, a, b, name: d.name ?? "", retail: toBaht(d.retail_off_satang), agent: toBaht(d.agent_off_satang),
                                    keep: toBaht(d.min_profit_satang), ends: thaiDay(d.ends_at), active: d.active,
                                })}>
                                    <Pencil aria-hidden="true" /> แก้ไข
                                </Button>
                                <Button size="sm" variant="soft" disabled={busy} onClick={() => toggle(d)}>{d.active ? "ปิดโปร" : "เปิดโปร"}</Button>
                                <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => void remove(d)}>
                                    <Trash2 aria-hidden="true" /> ลบ
                                </Button>
                            </div>
                        </li>
                    );
                })}
            </ul>
            {form && <PairForm initial={form} variants={variants} onClose={() => setForm(null)} />}
        </div>
    );
}

function Profit({ rows }: { rows: ReturnType<typeof sides> }) {
    return (
        <div className="grid gap-2 sm:grid-cols-2">
            {rows.map((r) => (
                <dl key={r.label} className="grid grid-cols-2 content-start gap-y-0.5 rounded-xl bg-muted/50 p-3 text-sm tabular-nums">
                    <dt className="col-span-2 font-medium">{r.label}</dt>
                    <dt className="text-muted-foreground">ซื้อแยก</dt>
                    <dd className="text-right">{formatTHB(r.base)}</dd>
                    <dt className="text-muted-foreground">ลดจริง</dt>
                    <dd className="text-right">{formatTHB(r.off)}</dd>
                    <dt className="text-muted-foreground">ราคาคู่</dt>
                    <dd className="text-right font-semibold text-primary">{formatTHB(r.price)}</dd>
                    <dt className="text-muted-foreground">กำไรที่เหลือ</dt>
                    <dd className={cn("text-right font-semibold", r.profit !== null && r.profit > 0 ? "text-success" : "text-destructive")}>
                        {r.profit === null ? "ยังไม่ใส่ต้นทุน" : formatTHB(r.profit)}
                    </dd>
                    {r.capped && r.cost !== null && (
                        <dd className="col-span-2 text-xs text-warning">
                            ตั้งไว้ {formatTHB(r.want)} แต่กำไรไม่พอ ระบบลดให้แค่ {formatTHB(r.off)}
                        </dd>
                    )}
                </dl>
            ))}
        </div>
    );
}

function PairForm({ initial, variants, onClose }: { initial: Form; variants: Variant[]; onClose: () => void }) {
    const router = useRouter();
    const [form, setForm] = useState(initial);
    // ช่องที่กำลังเลือกแอปอยู่ (เปิดฟอร์มใหม่ = เริ่มเลือกแอปแรกเลย)
    const [picking, setPicking] = useState<"a" | "b" | null>(initial.a ? null : "a");
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();
    const set = (patch: Partial<Form>) => {
        setError(null);
        setForm((f) => ({ ...f, ...patch }));
    };
    const { a, b } = form;
    const [retail, agent, keep] = [toSatang(form.retail), toSatang(form.agent), toSatang(form.keep)];
    const valid = [retail, agent, keep].every((n) => Number.isFinite(n) && n >= 0);
    const rows = a && b && valid ? sides(a, b, retail, agent, Math.max(keep, 100)) : null;
    const noCost = [a, b].filter((v): v is Variant => v?.cost_satang === null);

    async function save() {
        if (!a || !b) return setError("เลือกแอปให้ครบ 2 แอป");
        if (!valid) return setError("ใส่ตัวเลขให้ถูกต้อง");
        if (retail + agent <= 0) return setError("ใส่ส่วนลดอย่างน้อย 1 กลุ่ม");
        if (keep < 100) return setError("กำไรขั้นต่ำต้องไม่น้อยกว่า 1 บาท");
        const capped = rows?.filter((r) => r.capped && r.off > 0) ?? [];
        if (capped.length && !(await confirm({
            title: "ส่วนลดมากกว่ากำไรที่มี",
            description: capped.map((r) => `${r.label}ลดได้จริง ${formatTHB(r.off)} เหลือกำไร ${formatTHB(r.profit ?? 0)}`).join(" · "),
            confirmText: "บันทึกตามนี้",
        }))) return;
        start(async () => {
            const res = await savePairDeal(form.id, {
                name: form.name, variant_a: a.variant_id, variant_b: b.variant_id, retail_off_satang: retail, agent_off_satang: agent,
                min_profit_satang: keep, active: form.active, ends_at: endOfDay(form.ends),
            });
            if (!res.ok) return setError(res.message);
            toast.success("บันทึกคู่นี้แล้ว");
            router.refresh();
            onClose();
        });
    }

    const choose = (v: Variant) => {
        const next = { ...form, [picking!]: v };
        set(next);
        setPicking(!next.a ? "a" : !next.b ? "b" : null);
    };
    const baht = (key: "retail" | "agent" | "keep", label: string, hint?: string) => (
        <label className="flex flex-col gap-1 text-sm">
            <span>{label}</span>
            <Input type="number" inputMode="decimal" min={0} step="1" placeholder="0" value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
            {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
        </label>
    );

    return (
        <Modal
            open
            onOpenChange={(next) => !next && !pending && onClose()}
            size="lg"
            title={form.id ? "แก้ไขคู่" : "จับคู่แอป"}
            footer={
                <>
                    <Button variant="ghost" disabled={pending} onClick={onClose}>ยกเลิก</Button>
                    <Button loading={pending} disabled={!a || !b} onClick={() => void save()}>บันทึก</Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    {(["a", "b"] as const).map((side, i) => {
                        const v = form[side];
                        return [
                            i === 1 && <Plus key="plus" className="size-5 text-primary" aria-hidden="true" />,
                            <button
                                key={side}
                                type="button"
                                aria-pressed={picking === side}
                                aria-label={`แอปที่ ${i + 1}: ${v ? `${v.product_name} ${v.variant_name}` : "ยังไม่ได้เลือก"}`}
                                onClick={() => setPicking(picking === side && v ? null : side)}
                                className={cn("flex h-full min-h-36 min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 text-center text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                                    picking === side ? "border-primary bg-primary/5" : v ? "border-border" : "border-dashed border-border")}
                            >
                                {v ? (
                                    <>
                                        <PairTile app={v} className="w-14 border border-border" />
                                        <span className="w-full min-w-0">
                                            <b className="line-clamp-2 font-medium">{v.product_name}</b>
                                            <span className="line-clamp-1 text-xs text-muted-foreground">{v.variant_name}</span>
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <Plus className="size-8 text-primary" aria-hidden="true" />
                                        เลือกแอปที่ {i + 1}
                                    </>
                                )}
                            </button>,
                        ];
                    })}
                </div>

                {picking && <Picker variants={variants} taken={(picking === "a" ? b : a)?.variant_id} onPick={choose} />}

                {a && b && !picking && (
                    <>
                        {noCost.length > 0 && (
                            <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                                {noCost.map((v) => `${v.product_name} · ${v.variant_name}`).join(" และ ")} ยังไม่ได้ใส่ต้นทุน ระบบจึงกันขาดทุนให้ไม่ได้{" "}
                                <a href={`/admin/products/${noCost[0]!.product_id}`} className="underline">ใส่ต้นทุน</a>
                            </p>
                        )}
                        <div className="grid gap-3 sm:grid-cols-3">
                            {baht("retail", "ลดให้ลูกค้าปลีก (บาท)", "0 = ไม่ลด")}
                            {baht("agent", "ลดให้ตัวแทน (บาท)", "ลดต่อจากราคาตัวแทน")}
                            {baht("keep", "กำไรขั้นต่ำต่อคู่ (บาท)", "ระบบไม่ลดเกินจุดนี้")}
                        </div>
                        {rows && <Profit rows={rows} />}
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-sm">
                                <span>ชื่อโปร (ไม่บังคับ)</span>
                                <Input maxLength={80} placeholder="เช่น โปรดูโอ้สายซีรีส์" value={form.name} onChange={(e) => set({ name: e.target.value })} />
                            </label>
                            <label className="flex flex-col gap-1 text-sm">
                                <span>วันสุดท้าย (ไม่บังคับ)</span>
                                <Input type="date" value={form.ends} onChange={(e) => set({ ends: e.target.value })} />
                            </label>
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" className="size-4 accent-primary" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />
                            เปิดขายคู่นี้ทันที
                        </label>
                    </>
                )}
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            </div>
        </Modal>
    );
}

/** รายการแอปพรีเมียมแบบพร้อมส่งให้กดเลือก */
function Picker({ variants, taken, onPick }: { variants: Variant[]; taken?: string; onPick: (v: Variant) => void }) {
    const [q, setQ] = useState("");
    const words = q.trim().toLowerCase();
    const list = variants.filter((v) => v.variant_id !== taken && `${v.product_name} ${v.variant_name}`.toLowerCase().includes(words));
    return (
        <div className="flex flex-col gap-2">
            <SearchInput label="ค้นหาแอป" placeholder="ค้นหาแอป" value={q} onChange={(e) => setQ(e.target.value)} />
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                {list.map((v) => (
                    <li key={v.variant_id}>
                        <button
                            type="button"
                            onClick={() => onPick(v)}
                            className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                            <PairTile app={v} className="w-11 border border-border" />
                            <span className="min-w-0 flex-1">
                                <b className="block truncate font-medium">{v.product_name}</b>
                                <span className="block truncate text-xs text-muted-foreground">{v.variant_name} · เหลือ {v.available}</span>
                            </span>
                            <span className="shrink-0 text-right text-xs tabular-nums">
                                <span className="block">ปลีก {formatTHB(v.retail_satang)}</span>
                                <span className="block text-muted-foreground">ตัวแทน {formatTHB(v.agent_satang)}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
            {!list.length && (
                <p className="py-4 text-center text-sm text-muted-foreground">
                    ไม่พบแอป · จับคู่ได้เฉพาะแอปพรีเมียมแบบพร้อมส่งที่เปิดขายและตั้งแม่แบบสต๊อกแล้ว
                </p>
            )}
        </div>
    );
}
