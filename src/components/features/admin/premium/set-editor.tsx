"use client";

import { Lock } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { loadPremiumSet, notifyPremiumSet, updatePremiumSet } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Modal, Sheet, toast } from "@/components/ui/overlay";
import { FIELD_KINDS, isDateKind, type TemplateField } from "@/lib/premium";

import RuleNote, { type RuleForm } from "./rule-note";

interface Values {
    values: Record<string, string>;
    pins: Record<string, string>;
    slots: number[];
    note: string;
}

/**
 * แก้ข้อมูลของ 1 บัญชี (ทุกจอ รวมที่ขายแล้ว: ลูกค้าเห็นค่าใหม่ในประวัติการสั่งซื้อทันที) → API GET/PUT /admin/premium/sets/:id
 * ใช้ที่ stock-table.tsx · เปิดเมื่อถูกวาง ปิดด้วย onClose
 */
export function SetEditor({
    setId,
    fields: packFields,
    rules,
    canManage,
    onClose,
    onSaved,
}: {
    setId: string;
    fields: TemplateField[];
    /** แม่ฟอร์มกฎการใช้งาน (ช่องหมายเหตุ) */
    rules: RuleForm[];
    canManage: boolean;
    onClose: () => void;
    onSaved: () => void;
}) {
    const [edit, setEdit] = useState<Values | null>(null);
    const [pending, start] = useTransition();
    /** จำนวนจอของบัญชีนี้ที่ลูกค้าซื้อไปแล้ว */
    const [sold, setSold] = useState(0);
    // ใช้ช่องที่บันทึกไว้กับบัญชีนี้ (ของเดิมที่ย้ายมามีช่อง «ข้อมูลบัญชี» ช่องเดียว ไม่ตรงกับแม่แบบปัจจุบัน)
    const [fields, setFields] = useState(packFields);
    const stock = fields.filter((f) => f.audience === "stock" && f.kind !== "slot");
    const perSlotPin = stock.find((f) => f.kind === "pin" && f.per_slot);

    useEffect(() => {
        let open = true;
        void loadPremiumSet(setId).then((res) => {
            if (!open) return;
            if (!res.ok) {
                toast.error(res.message);
                return onClose();
            }
            const d = res.data.data as Partial<Values>;
            setFields((res.data as { fields?: TemplateField[] }).fields ?? packFields);
            setSold(res.data.sold);
            setEdit({ values: d.values ?? {}, pins: d.pins ?? {}, slots: d.slots ?? [], note: d.note ?? "" });
        });
        return () => {
            open = false;
        };
        // โหลดครั้งเดียวต่อบัญชี
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [setId]);

    function save() {
        if (!edit) return;
        start(async () => {
            const res = await updatePremiumSet(setId, { values: edit.values, pins: edit.pins, note: edit.note });
            if (!res.ok) return void toast.error(res.message);
            toast.success("บันทึกแล้ว", {
                description: res.data.sold ? `ลูกค้า ${res.data.sold} จอเห็นข้อมูลใหม่ในประวัติแล้ว · กดกระดิ่งในแถวเพื่อแจ้งลูกค้า` : undefined,
            });
            onSaved();
        });
    }

    return (
        <Sheet
            open
            onOpenChange={(o) => !o && onClose()}
            side="right"
            title="แก้ข้อมูลบัญชีนี้"
            description="มีผลกับทุกจอของบัญชีนี้ · กรอกครบ = พร้อมขายอัตโนมัติ (ที่ซ่อนไว้ยังซ่อนต่อ)"
            footer={
                <Button loading={pending} disabled={!edit} onClick={save}>
                    บันทึก
                </Button>
            }
        >
            {!edit ? (
                <p className="text-sm text-muted-foreground">กำลังโหลด…</p>
            ) : (
                <div className="flex flex-col gap-3">
                    {sold > 0 && (
                        <p className="rounded-xl bg-pastel-peach p-3 text-sm">
                            บัญชีนี้ขายไปแล้ว {sold} จอ บันทึกแล้วลูกค้าจะเห็นข้อมูลใหม่ในประวัติการสั่งซื้อทันที
                        </p>
                    )}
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
                                    onChange={(e) => setEdit({ ...edit, values: { ...edit.values, [x.key]: e.target.value } })}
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
                                        onChange={(e) => setEdit({ ...edit, pins: { ...edit.pins, [String(n)]: e.target.value } })}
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
    );
}

/** แจ้งลูกค้าทุกคนที่ได้ของจากบัญชีนี้ (แจ้งเตือนในเว็บ) → API POST /admin/premium/sets/:id/notify */
export function SetNotify({ setId, onClose }: { setId: string; onClose: () => void }) {
    const [title, setTitle] = useState("แจ้งเรื่องบัญชีที่คุณซื้อ");
    const [message, setMessage] = useState("");
    const [pending, start] = useTransition();

    function send() {
        start(async () => {
            const res = await notifyPremiumSet(setId, { title, message });
            if (!res.ok) return void toast.error(res.message);
            toast.success(res.data.notified ? `แจ้งลูกค้าแล้ว ${res.data.notified} ออเดอร์` : "บัญชีนี้ยังไม่มีลูกค้า");
            onClose();
        });
    }

    return (
        <Modal
            open
            onOpenChange={(o) => !o && onClose()}
            title="แจ้งลูกค้าทุกคนที่ใช้บัญชีนี้"
            description="ส่งเป็นแจ้งเตือนในเว็บ ลิงก์ไปหน้าคำสั่งซื้อของแต่ละคน · ห้ามใส่รหัสผ่านหรือข้อมูลลับ"
            footer={
                <Button loading={pending} disabled={!title.trim() || !message.trim()} onClick={send}>
                    ส่งแจ้งเตือน
                </Button>
            }
        >
            <div className="flex flex-col gap-3 text-sm">
                <label className="flex flex-col gap-1">
                    หัวข้อ
                    <Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1">
                    ข้อความ
                    <Textarea
                        value={message}
                        maxLength={1000}
                        rows={4}
                        placeholder="เช่น บัญชีมีปัญหาชั่วคราว ทีมงานกำลังแก้ไข จะแจ้งอีกครั้งภายในวันนี้"
                        onChange={(e) => setMessage(e.target.value)}
                    />
                </label>
            </div>
        </Modal>
    );
}
