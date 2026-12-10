"use client";

import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deletePremiumTemplate, savePremiumTemplate } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import { FIELD_KINDS, type FieldKind, move, type TemplateField } from "@/lib/premium";
import { cn } from "@/lib/utils";

export interface Template {
    id: string;
    name: string;
    fields: TemplateField[];
}

/** แม่แบบเริ่มต้น (ครบทุกชนิดช่องที่ใช้บ่อย) → แก้ชื่อ/ลบ/เรียงได้ */
const STARTER: TemplateField[] = [
    { key: "email", kind: "email", label: "อีเมล", required: true, audience: "stock", deliver: true, per_slot: false },
    {
        key: "password",
        kind: "password",
        label: "รหัสผ่าน",
        required: true,
        audience: "stock",
        deliver: true,
        per_slot: false,
    },
    { key: "screen", kind: "slot", label: "จอ", required: false, audience: "stock", deliver: true, per_slot: false },
    { key: "pin", kind: "pin", label: "PIN", required: false, audience: "stock", deliver: true, per_slot: true },
    {
        key: "expires",
        kind: "expires_at",
        label: "หมดอายุ",
        required: false,
        audience: "stock",
        deliver: true,
        per_slot: false,
    },
];

const autoKey = (kind: string, fields: TemplateField[]) => {
    let n = 1;
    while (fields.some((f) => f.key === (n === 1 ? kind : `${kind}_${n}`))) n++;
    return n === 1 ? kind : `${kind}_${n}`;
};

/**
 * จัดการแม่แบบฟอร์มแอปพรีเมียม → API /admin/premium/templates (premium.service.ts)
 * ช่องแบ่ง 3 แบบ: ช่องสต๊อก (แอดมินกรอก) · ช่องลูกค้ากรอกก่อนซื้อ · ช่องที่ส่งมอบให้ลูกค้า (deliver)
 * ลากเรียงลำดับได้ (หรือกดลูกศรขึ้นลง) + ตัวอย่างหน้าร้านและการ์ดส่งมอบ
 */
export default function TemplateEditor({ templates }: { templates: Template[] }) {
    const router = useRouter();
    const [editing, setEditing] = useState<Template | null>(null);
    const [pending, start] = useTransition();
    const [drag, setDrag] = useState<number | null>(null);

    const setFields = (fn: (f: TemplateField[]) => TemplateField[]) =>
        setEditing((t) => (t ? { ...t, fields: fn(t.fields) } : t));
    const patch = (i: number, p: Partial<TemplateField>) =>
        setFields((fs) => fs.map((f, n) => (n === i ? { ...f, ...p } : f)));

    function save() {
        if (!editing) return;
        start(async () => {
            const res = await savePremiumTemplate(editing.id || null, { name: editing.name, fields: editing.fields });
            toast.result(res, "บันทึกแม่แบบแล้ว");
            if (res.ok) {
                setEditing(null);
                router.refresh();
            }
        });
    }

    async function remove(t: Template) {
        if (
            !(await confirm({
                title: `ลบแม่แบบ "${t.name}"?`,
                description: "ลบได้เฉพาะแม่แบบที่ยังไม่ผูกกับแพ็กเกจ",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await deletePremiumTemplate(t.id);
            toast.result(res, "ลบแม่แบบแล้ว");
            if (res.ok) router.refresh();
        });
    }

    if (!editing)
        return (
            <div className="flex flex-col gap-3">
                <ul className="grid gap-3 sm:grid-cols-2">
                    {templates.map((t) => (
                        <li key={t.id} className="flex flex-col gap-2 rounded-2xl border border-border bg-card shadow-sm p-4">
                            <p className="font-medium">{t.name}</p>
                            <p className="text-xs text-muted-foreground">{t.fields.map((f) => f.label).join(" · ")}</p>
                            <div className="flex gap-2">
                                <Button size="sm" variant="soft" onClick={() => setEditing(structuredClone(t))}>
                                    แก้ไข
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                        setEditing({ ...structuredClone(t), id: "", name: `${t.name} (สำเนา)` })
                                    }
                                >
                                    คัดลอก
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => void remove(t)} disabled={pending}>
                                    <Trash2 aria-hidden="true" /> ลบ
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
                <Button
                    className="w-fit"
                    size="sm"
                    onClick={() => setEditing({ id: "", name: "", fields: structuredClone(STARTER) })}
                >
                    <Plus aria-hidden="true" /> สร้างแม่แบบใหม่
                </Button>
            </div>
        );

    const stock = editing.fields.filter((f) => f.audience === "stock");
    const buyer = editing.fields.filter((f) => f.audience === "buyer");
    const delivered = stock.filter((f) => f.deliver);

    return (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card shadow-sm p-4">
                <label className="flex flex-col gap-1 text-sm">
                    ชื่อแม่แบบ
                    <Input
                        value={editing.name}
                        maxLength={80}
                        placeholder="เช่น Netflix จอหาร"
                        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    />
                </label>
                <ol className="flex flex-col gap-2">
                    {editing.fields.map((f, i) => (
                        <li
                            key={i}
                            draggable
                            onDragStart={() => setDrag(i)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                                if (drag !== null) setFields((fs) => move(fs, drag, i));
                                setDrag(null);
                            }}
                            className={cn(
                                "grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[auto_1fr_1fr_1fr_auto]",
                                drag === i && "opacity-50",
                            )}
                        >
                            <GripVertical
                                className="mt-2 size-4 cursor-grab text-muted-foreground"
                                aria-hidden="true"
                            />
                            <label className="flex flex-col gap-1 text-xs">
                                ชื่อที่แสดง
                                <Input
                                    value={f.label}
                                    maxLength={60}
                                    onChange={(e) => patch(i, { label: e.target.value })}
                                />
                            </label>
                            <label className="flex flex-col gap-1 text-xs">
                                ชนิด
                                <select
                                    className="h-11 rounded-xl border border-input bg-card px-3 text-sm"
                                    value={f.kind}
                                    onChange={(e) => {
                                        const kind = e.target.value as FieldKind;
                                        patch(i, {
                                            kind,
                                            per_slot: kind === "pin" ? f.per_slot : false,
                                            audience: FIELD_KINDS[kind].buyer ? f.audience : "stock",
                                        });
                                    }}
                                >
                                    {Object.entries(FIELD_KINDS).map(([k, v]) => (
                                        <option key={k} value={k}>
                                            {v.label}
                                            {v.secret ? " (ความลับ)" : ""}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="flex flex-col gap-1 text-xs">
                                ใครกรอก
                                <select
                                    className="h-11 rounded-xl border border-input bg-card px-3 text-sm"
                                    value={f.audience}
                                    onChange={(e) => patch(i, { audience: e.target.value as "stock" | "buyer" })}
                                >
                                    <option value="stock">แอดมิน (ตอนเพิ่มสต๊อก)</option>
                                    {FIELD_KINDS[f.kind].buyer && <option value="buyer">ลูกค้า (ก่อนซื้อ)</option>}
                                </select>
                            </label>
                            <div className="flex items-end gap-1">
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label="เลื่อนขึ้น"
                                    onClick={() => setFields((fs) => move(fs, i, i - 1))}
                                >
                                    <ArrowUp aria-hidden="true" />
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label="เลื่อนลง"
                                    onClick={() => setFields((fs) => move(fs, i, i + 1))}
                                >
                                    <ArrowDown aria-hidden="true" />
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label={`ลบช่อง ${f.label}`}
                                    onClick={() => setFields((fs) => fs.filter((_, n) => n !== i))}
                                >
                                    <Trash2 aria-hidden="true" />
                                </Button>
                            </div>
                            <div className="flex flex-wrap gap-4 text-xs sm:col-span-5 sm:ps-6">
                                <label className="flex items-center gap-1.5">
                                    <input
                                        type="checkbox"
                                        className="accent-primary"
                                        checked={f.required}
                                        onChange={(e) => patch(i, { required: e.target.checked })}
                                    />
                                    บังคับกรอก
                                </label>
                                {f.audience === "stock" && (
                                    <label className="flex items-center gap-1.5">
                                        <input
                                            type="checkbox"
                                            className="accent-primary"
                                            checked={f.deliver}
                                            onChange={(e) => patch(i, { deliver: e.target.checked })}
                                        />
                                        ส่งให้ลูกค้า
                                    </label>
                                )}
                                {f.kind === "pin" && (
                                    <label className="flex items-center gap-1.5">
                                        <input
                                            type="checkbox"
                                            className="accent-primary"
                                            checked={f.per_slot}
                                            onChange={(e) => patch(i, { per_slot: e.target.checked })}
                                        />
                                        แยก PIN ตามจอ
                                    </label>
                                )}
                                <span className="text-muted-foreground">คีย์: {f.key}</span>
                            </div>
                        </li>
                    ))}
                </ol>
                <div className="flex flex-wrap gap-2">
                    <select
                        aria-label="เพิ่มช่อง"
                        className="h-9 rounded-full border border-input bg-card px-3 text-sm"
                        value=""
                        onChange={(e) => {
                            const kind = e.target.value as FieldKind;
                            if (!kind) return;
                            setFields((fs) => [
                                ...fs,
                                {
                                    key: autoKey(kind, fs),
                                    kind,
                                    label: FIELD_KINDS[kind].label,
                                    required: false,
                                    audience: "stock",
                                    deliver: true,
                                    per_slot: false,
                                },
                            ]);
                        }}
                    >
                        <option value="">+ เพิ่มช่อง…</option>
                        {Object.entries(FIELD_KINDS).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v.label}
                            </option>
                        ))}
                    </select>
                    <span className="ms-auto" />
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                        ยกเลิก
                    </Button>
                    <Button size="sm" loading={pending} onClick={save}>
                        บันทึกแม่แบบ
                    </Button>
                </div>
            </div>

            {/* ตัวอย่าง: หน้าร้าน (ช่องที่ลูกค้ากรอก) + การ์ดส่งมอบ (ค่าตัวอย่าง ไม่ใช่ข้อมูลจริง) */}
            <aside className="flex flex-col gap-4">
                <section className="rounded-2xl border border-border bg-card shadow-sm p-4 text-sm">
                    <h3 className="mb-2 font-medium">ตัวอย่างหน้าร้าน</h3>
                    {buyer.length ? (
                        buyer.map((f) => (
                            <label key={f.key} className="mb-2 flex flex-col gap-1">
                                {f.label}
                                {f.required && <span className="text-destructive"> *</span>}
                                <Input disabled placeholder={FIELD_KINDS[f.kind].sample} />
                            </label>
                        ))
                    ) : (
                        <p className="text-muted-foreground">ลูกค้าไม่ต้องกรอกอะไรก่อนซื้อ</p>
                    )}
                    <p className="mt-2 text-muted-foreground">
                        ได้รับ: {delivered.map((f) => f.label).join(" · ") || "-"}
                    </p>
                </section>
                <section className="rounded-xl bg-pastel-mint/60 p-4 text-sm">
                    <h3 className="mb-2 font-medium">ตัวอย่างการ์ดส่งมอบ</h3>
                    <dl className="divide-y divide-border rounded-lg bg-card p-3">
                        {delivered.map((f) => (
                            <div key={f.key} className="flex justify-between gap-2 py-1.5">
                                <dt className="text-muted-foreground">{f.label}</dt>
                                <dd>{FIELD_KINDS[f.kind].sample}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className="mt-2 text-xs text-muted-foreground">"ความลับ" = เข้ารหัสเก็บ แสดงเฉพาะเจ้าของออเดอร์และแอดมิน</p>
                </section>
                {stock.length === 0 && <p className="text-sm text-warning">ต้องมีช่องที่แอดมินกรอกอย่างน้อย 1 ช่อง</p>}
            </aside>
        </div>
    );
}
