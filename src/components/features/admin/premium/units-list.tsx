"use client";

import { Ban, BellRing, CheckCheck, Lock, Pause, Pencil, Play, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
    bulkPremiumUnits,
    loadPremiumSet,
    notifyPremiumSet,
    pausePremiumSet,
    updatePremiumSet,
} from "@/app/actions/premium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Modal, Sheet, Tip, toast } from "@/components/ui/overlay";
import { FIELD_KINDS, isDateKind, type TemplateField, UNIT_STATUS } from "@/lib/premium";
import { cn } from "@/lib/utils";

import RuleNote, { type RuleForm } from "./rule-note";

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
 * อัปเดตหลายรายการ: ติ๊กจอ (หรือ «เลือกทั้งฟอร์ม») → แถบล่าง พักขาย / เปิดขาย / ตรวจแล้ว ขายต่อได้ / ยกเลิกจอ
 * → API /admin/premium/sets/:id และ /admin/premium/units/bulk (premium.service.ts)
 */

/** ปุ่มอัปเดตหลายรายการ → action ของ API bulkUnits */
const BULK = [
    { action: "pause", label: "พักขาย", icon: Pause, hint: "จอว่าง/ข้อมูลไม่ครบ → พักขาย" },
    { action: "resume", label: "เปิดขาย", icon: Play, hint: "พักขาย → ว่าง" },
    { action: "reviewed", label: "ตรวจแล้ว ขายต่อได้", icon: CheckCheck, hint: "จอเดิมที่รอตรวจ → ว่าง" },
    { action: "void", label: "ยกเลิกจอ", icon: Ban, hint: "ไม่ขายอีก" },
] as const;
export default function UnitsList({
    sets,
    fields,
    rules,
    canManage,
}: {
    sets: SetRow[];
    fields: TemplateField[];
    /** แม่ฟอร์มกฎการใช้งาน (ช่องหมายเหตุ) */
    rules: RuleForm[];
    canManage: boolean;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [affected, setAffected] = useState<Affected | null>(null);
    // แจ้งลูกค้าทุกคนในชุด (แจ้งเตือนในเว็บ) → API POST /admin/premium/sets/:id/notify
    const [notify, setNotify] = useState<{ setId: string; title: string; message: string } | null>(null);
    const [affectedSet, setAffectedSet] = useState<string | null>(null);
    // จอที่ติ๊กไว้ (อัปเดตหลายรายการ)
    const [picked, setPicked] = useState<Set<string>>(new Set());
    const toggle = (ids: string[], on: boolean) =>
        setPicked((p) => {
            const n = new Set(p);
            for (const id of ids) {
                if (on) n.add(id);
                else n.delete(id);
            }
            return n;
        });

    async function runBulk(action: (typeof BULK)[number]["action"], label: string) {
        if (
            action === "void" &&
            !(await confirm({
                title: `ยกเลิก ${picked.size} จอ?`,
                description: "จอที่ยกเลิกจะไม่ถูกขายอีก (จอที่ขายแล้วระบบข้ามให้)",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await bulkPremiumUnits({ ids: [...picked], action });
            if (!res.ok) return void toast.error(res.message);
            toast.success(`${label} ${res.data.changed} จอ`, {
                description: res.data.skipped ? `ข้าม ${res.data.skipped} จอ (สถานะไม่ตรงเงื่อนไข)` : undefined,
            });
            setPicked(new Set());
            router.refresh();
        });
    }

    function sendNotify() {
        if (!notify) return;
        start(async () => {
            const res = await notifyPremiumSet(notify.setId, { title: notify.title, message: notify.message });
            if (!res.ok) return void toast.error(res.message);
            toast.success(res.data.notified ? `แจ้งลูกค้าแล้ว ${res.data.notified} ออเดอร์` : "ชุดนี้ยังไม่มีลูกค้า");
            setNotify(null);
        });
    }
    const openNotify = (setId: string) => setNotify({ setId, title: "แจ้งเรื่องบัญชีที่คุณซื้อ", message: "" });
    const [edit, setEdit] = useState<{
        id: string;
        values: Record<string, string>;
        pins: Record<string, string>;
        slots: number[];
        note: string;
    } | null>(null);
    const stock = fields.filter((f) => f.audience === "stock" && f.kind !== "slot");
    const perSlotPin = stock.find((f) => f.kind === "pin" && f.per_slot);

    async function pause(s: SetRow, paused: boolean) {
        if (
            paused &&
            !(await confirm({
                title: `พักขายฟอร์มที่ ${s.form_no}?`,
                description: "หน่วยที่ยังไม่ขายจะไม่ถูกขายจนกว่าจะเปิดขายอีกครั้ง",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await pausePremiumSet(s.id, paused);
            if (!res.ok) return void toast.error(res.message);
            toast.success(`${paused ? "พักขาย" : "เปิดขาย"} ${res.data.units} จอ`);
            if (res.data.affected_orders.length) {
                setAffectedSet(s.id);
                setAffected(res.data.affected_orders as Affected);
            }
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
                note?: string;
            };
            setEdit({ id, values: d.values ?? {}, pins: d.pins ?? {}, slots: d.slots ?? [], note: d.note ?? "" });
        });
    }

    function saveEdit() {
        if (!edit) return;
        start(async () => {
            const res = await updatePremiumSet(edit.id, { values: edit.values, pins: edit.pins, note: edit.note });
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
                    <li key={s.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-card shadow-sm p-4">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <b>ฟอร์มที่ {s.form_no}</b>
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
                            {(() => {
                                const ids = s.units.map((u) => u.id);
                                const all = ids.every((id) => picked.has(id));
                                return (
                                    <Button size="sm" variant="ghost" onClick={() => toggle(ids, !all)}>
                                        {all ? "ยกเลิกเลือกฟอร์มนี้" : "เลือกทั้งฟอร์ม"}
                                    </Button>
                                );
                            })()}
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
                                    <Pause aria-hidden="true" /> พักขายทั้งฟอร์ม
                                </Button>
                            )}
                            {s.units.some((u) => u.delivered_order_item_id) && (
                                <Button size="sm" variant="ghost" onClick={() => openNotify(s.id)}>
                                    <BellRing aria-hidden="true" /> แจ้งลูกค้าในชุด
                                </Button>
                            )}
                        </div>
                        <ul className="flex flex-wrap gap-2">
                            {s.units.map((u) => {
                                const st = UNIT_STATUS[u.status] ?? { label: u.status, tone: "neutral" as const };
                                return (
                                    <li
                                        key={u.id}
                                        className={cn(
                                            "flex flex-col gap-1 rounded-lg border px-3 py-2 text-xs transition-colors",
                                            picked.has(u.id) ? "border-primary bg-primary/5" : "border-border",
                                        )}
                                    >
                                        <label className="flex items-center gap-1.5 font-medium">
                                            <input
                                                type="checkbox"
                                                className="size-3.5 accent-primary"
                                                checked={picked.has(u.id)}
                                                onChange={(e) => toggle([u.id], e.target.checked)}
                                            />
                                            {u.slot ? `จอ ${u.slot}` : "ไม่มีหมายเลขจอ"}
                                        </label>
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

            {/* แถบอัปเดตหลายรายการ (ขึ้นเมื่อติ๊กอย่างน้อย 1 จอ) */}
            {picked.size > 0 && (
                <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/95 p-2 shadow-lg backdrop-blur">
                    <b className="px-2 text-sm">เลือก {picked.size} จอ</b>
                    {BULK.map((b) => (
                        <Tip key={b.action} content={b.hint}>
                            <Button
                                size="sm"
                                variant={b.action === "void" ? "ghost" : "soft"}
                                className={b.action === "void" ? "text-destructive" : undefined}
                                disabled={pending}
                                onClick={() => void runBulk(b.action, b.label)}
                            >
                                <b.icon aria-hidden="true" /> {b.label}
                            </Button>
                        </Tip>
                    ))}
                    <Button size="sm" variant="ghost" className="ms-auto" onClick={() => setPicked(new Set())}>
                        <X aria-hidden="true" /> ล้างที่เลือก
                    </Button>
                </div>
            )}

            <Modal
                open={affected !== null}
                onOpenChange={(o) => !o && setAffected(null)}
                title="ออเดอร์ที่เคยได้หน่วยจากชุดนี้"
                description="ใช้ติดต่อลูกค้าหากบัญชีมีปัญหา"
                footer={
                    affectedSet && (
                        <Button
                            onClick={() => {
                                setAffected(null);
                                openNotify(affectedSet);
                            }}
                        >
                            <BellRing aria-hidden="true" /> แจ้งลูกค้าทุกคน
                        </Button>
                    )
                }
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

            <Modal
                open={notify !== null}
                onOpenChange={(o) => !o && setNotify(null)}
                title="แจ้งลูกค้าทุกคนในชุดนี้"
                description="ส่งเป็นแจ้งเตือนในเว็บ ลิงก์ไปหน้าคำสั่งซื้อของแต่ละคน · ห้ามใส่รหัสผ่านหรือข้อมูลลับ"
                footer={
                    <Button
                        loading={pending}
                        disabled={!notify?.title.trim() || !notify?.message.trim()}
                        onClick={sendNotify}
                    >
                        ส่งแจ้งเตือน
                    </Button>
                }
            >
                {notify && (
                    <div className="flex flex-col gap-3 text-sm">
                        <label className="flex flex-col gap-1">
                            หัวข้อ
                            <Input
                                value={notify.title}
                                maxLength={120}
                                onChange={(e) => setNotify({ ...notify, title: e.target.value })}
                            />
                        </label>
                        <label className="flex flex-col gap-1">
                            ข้อความ
                            <textarea
                                value={notify.message}
                                maxLength={1000}
                                rows={4}
                                placeholder="เช่น บัญชีมีปัญหาชั่วคราว ทีมงานกำลังแก้ไข จะแจ้งอีกครั้งภายในวันนี้"
                                onChange={(e) => setNotify({ ...notify, message: e.target.value })}
                                className="rounded-xl border border-input bg-card p-3"
                            />
                        </label>
                    </div>
                )}
            </Modal>

            <Sheet
                open={edit !== null}
                onOpenChange={(o) => !o && setEdit(null)}
                side="right"
                title="แก้ข้อมูลชุด"
                description="แก้ได้เฉพาะจอที่ยังไม่ขาย · กรอกครบ = ว่าง พร้อมขายอัตโนมัติ"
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
                                        {FIELD_KINDS[x.kind].secret && (
                                            <Lock className="ms-1 inline size-3.5 text-muted-foreground" aria-label="ค่าความลับ" />
                                        )}
                                    </span>
                                    <Input
                                        type={isDateKind(x.kind) ? "datetime-local" : "text"}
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
                        <RuleNote
                            value={edit.note}
                            onChange={(note) => setEdit({ ...edit, note })}
                            rules={rules}
                            canSave={canManage}
                        />
                    </div>
                )}
            </Sheet>
        </>
    );
}
