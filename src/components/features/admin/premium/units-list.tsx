"use client";

import { Pause, Pencil, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { loadPremiumSet, pausePremiumSet, updatePremiumSet } from "@/app/actions/premium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Modal, Sheet, toast } from "@/components/ui/overlay";
import { FIELD_KINDS, type TemplateField, UNIT_STATUS } from "@/lib/premium";

interface UnitRow {
    id: string;
    slot: number | null;
    status: string;
    missing_fields: string[] | null;
    account_expires_at: string | null;
    delivered_order_item_id: string | null;
}
export interface SetRow {
    id: string;
    form_no: number;
    status: string;
    expires_at: string | null;
    receipt: { received_at: string; source: string | null } | null;
    units: UnitRow[];
}
type Affected = { slot: number | null; id?: string; order_no?: string; email?: string; status?: string }[];

const fmt = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });

/**
 * รายการชุด/หน่วยรายจอของแพ็กเกจ (กรองที่หน้า page.tsx ผ่าน query string)
 * พักขายทั้งชุด → แสดงออเดอร์ที่เคยได้หน่วยจากชุดนี้ (ไว้ตามแจ้งลูกค้า) · แก้ชุดร่างให้ครบ → พร้อมขาย
 * → API /admin/premium/sets/:id (premium.service.ts)
 */
export default function UnitsList({ sets, fields }: { sets: SetRow[]; fields: TemplateField[] }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [affected, setAffected] = useState<Affected | null>(null);
    const [edit, setEdit] = useState<{
        id: string;
        values: Record<string, string>;
        pins: Record<string, string>;
        slots: number[];
    } | null>(null);
    const stock = fields.filter((f) => f.audience === "stock" && f.kind !== "slot");
    const perSlotPin = stock.find((f) => f.kind === "pin" && f.per_slot);

    async function pause(s: SetRow, paused: boolean) {
        if (
            paused &&
            !(await confirm({
                title: `พักขายชุดฟอร์ม ${s.form_no}?`,
                description: "หน่วยที่ยังไม่ขายจะไม่ถูกขายจนกว่าจะเปิดขายอีกครั้ง",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await pausePremiumSet(s.id, paused);
            if (!res.ok) return void toast.error(res.message);
            toast.success(`${paused ? "พักขาย" : "เปิดขาย"} ${res.data.units} หน่วย`);
            if (res.data.affected_orders.length) setAffected(res.data.affected_orders as Affected);
            router.refresh();
        });
    }

    function openEdit(id: string) {
        start(async () => {
            const res = await loadPremiumSet(id);
            if (!res.ok) return void toast.error(res.message);
            const d = res.data.data as {
                values?: Record<string, string>;
                pins?: Record<string, string>;
                slots?: number[];
            };
            setEdit({ id, values: d.values ?? {}, pins: d.pins ?? {}, slots: d.slots ?? [] });
        });
    }

    function saveEdit() {
        if (!edit) return;
        start(async () => {
            const res = await updatePremiumSet(edit.id, { values: edit.values, pins: edit.pins });
            toast.result(res, "บันทึกชุดแล้ว");
            if (res.ok) {
                setEdit(null);
                router.refresh();
            }
        });
    }

    if (!sets.length) return <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">ไม่พบสต๊อกตามตัวกรอง</p>;

    return (
        <>
            <ul className="flex flex-col gap-3">
                {sets.map((s) => (
                    <li key={s.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <b>ชุดฟอร์ม {s.form_no}</b>
                            {s.receipt && (
                                <span className="text-muted-foreground">
                                    รับเข้า{" "}
                                    {new Date(s.receipt.received_at).toLocaleDateString("th-TH", {
                                        timeZone: "Asia/Bangkok",
                                    })}
                                    {s.receipt.source ? ` · ${s.receipt.source}` : ""}
                                </span>
                            )}
                            {s.expires_at && (
                                <span className="text-muted-foreground">· หมดอายุ {fmt(s.expires_at)}</span>
                            )}
                            {s.status === "paused" && <Badge tone="peach">ชุดนี้พักขาย</Badge>}
                            <span className="ms-auto" />
                            <Button size="sm" variant="ghost" onClick={() => openEdit(s.id)} disabled={pending}>
                                <Pencil aria-hidden="true" /> แก้ข้อมูล
                            </Button>
                            {s.status === "paused" ? (
                                <Button
                                    size="sm"
                                    variant="soft"
                                    onClick={() => void pause(s, false)}
                                    disabled={pending}
                                >
                                    <Play aria-hidden="true" /> เปิดขาย
                                </Button>
                            ) : (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => void pause(s, true)}
                                    disabled={pending}
                                >
                                    <Pause aria-hidden="true" /> พักขายทั้งชุด
                                </Button>
                            )}
                        </div>
                        <ul className="flex flex-wrap gap-2">
                            {s.units.map((u) => {
                                const st = UNIT_STATUS[u.status] ?? { label: u.status, tone: "neutral" as const };
                                return (
                                    <li
                                        key={u.id}
                                        className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2 text-xs"
                                    >
                                        <span className="font-medium">{u.slot ? `จอ ${u.slot}` : "ไม่มีหมายเลขจอ"}</span>
                                        <Badge tone={st.tone}>{st.label}</Badge>
                                        {u.missing_fields?.length ? (
                                            <span className="text-warning">ขาด {u.missing_fields.join(", ")}</span>
                                        ) : null}
                                    </li>
                                );
                            })}
                        </ul>
                    </li>
                ))}
            </ul>

            <Modal
                open={affected !== null}
                onOpenChange={(o) => !o && setAffected(null)}
                title="ออเดอร์ที่เคยได้หน่วยจากชุดนี้"
                description="ใช้ติดต่อลูกค้าหากบัญชีมีปัญหา"
            >
                <ul className="flex flex-col gap-1 text-sm">
                    {affected?.map((a, n) => (
                        <li key={n}>
                            {a.id ? (
                                <Link href={`/admin/orders/${a.id}`} className="text-primary hover:underline">
                                    {a.order_no}
                                </Link>
                            ) : (
                                "-"
                            )}{" "}
                            · {a.slot ? `จอ ${a.slot}` : "ไม่มีหมายเลขจอ"} · {a.email}
                        </li>
                    ))}
                </ul>
            </Modal>

            <Sheet
                open={edit !== null}
                onOpenChange={(o) => !o && setEdit(null)}
                side="right"
                title="แก้ข้อมูลชุด"
                description="แก้ได้เฉพาะหน่วยที่ยังไม่ขาย · กรอกครบ = พร้อมขายอัตโนมัติ"
                footer={
                    <Button loading={pending} onClick={saveEdit}>
                        บันทึก
                    </Button>
                }
            >
                {edit && (
                    <div className="flex flex-col gap-3">
                        {stock
                            .filter((x) => !(x === perSlotPin && edit.slots.length))
                            .map((x) => (
                                <label key={x.key} className="flex flex-col gap-1 text-sm">
                                    <span>
                                        {x.label}
                                        {x.required && <span className="text-destructive"> *</span>}
                                        {FIELD_KINDS[x.kind].secret && " 🔒"}
                                    </span>
                                    <Input
                                        type={x.kind === "expires_at" ? "datetime-local" : "text"}
                                        autoComplete="off"
                                        value={edit.values[x.key] ?? ""}
                                        onChange={(e) =>
                                            setEdit({ ...edit, values: { ...edit.values, [x.key]: e.target.value } })
                                        }
                                    />
                                </label>
                            ))}
                        {perSlotPin &&
                            [...edit.slots]
                                .sort((a, b) => a - b)
                                .map((n) => (
                                    <label key={n} className="flex flex-col gap-1 text-sm">
                                        {perSlotPin.label} จอ {n}
                                        <Input
                                            autoComplete="off"
                                            value={edit.pins[String(n)] ?? ""}
                                            onChange={(e) =>
                                                setEdit({
                                                    ...edit,
                                                    pins: { ...edit.pins, [String(n)]: e.target.value },
                                                })
                                            }
                                        />
                                    </label>
                                ))}
                    </div>
                )}
            </Sheet>
        </>
    );
}
