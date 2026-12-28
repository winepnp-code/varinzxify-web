"use client";

import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteResource, saveResource, toggleResource } from "@/app/actions/admin";
import { premiumRuleUsage } from "@/app/actions/premium";
import { StatusToggle } from "@/components/features/admin/status-toggle";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";

export interface RuleSet {
    id: string;
    title: string;
    body: string;
    phase: "before" | "after" | "both";
    active: boolean;
    sort: number;
}

const EMPTY: RuleSet = { id: "", title: "", body: "", phase: "both", active: true, sort: 0 };
const PHASES: Record<RuleSet["phase"], string> = {
    both: "ก่อนซื้อและหลังซื้อ",
    before: "ก่อนซื้อเท่านั้น",
    after: "หลังซื้อเท่านั้น",
};

/**
 * จัดการชุดกฎการใช้งาน แยกจากแม่แบบฟอร์ม (แท็บ «กฎการใช้งาน» ใน app/admin/premium/page.tsx)
 *   ตั้งไว้ครั้งเดียว → เลือกจากรายการตอนลงสต๊อก (rule-note.tsx) หรือผูกเป็นค่าเริ่มต้นของแพ็กเกจ (stock-defaults.tsx)
 *   บันทึก/ลบ → API /admin/r/rule_sets (ต้องมีสิทธิ์ products.manage)
 *   สต๊อกที่ลงไปแล้วและออเดอร์เก่าเก็บข้อความของตัวเองไว้ แก้หรือลบชุดกฎที่นี่ไม่กระทบ
 */
export default function RuleEditor({ rules }: { rules: RuleSet[] }) {
    const router = useRouter();
    const [editing, setEditing] = useState<RuleSet | null>(null);
    const [pending, start] = useTransition();

    function save() {
        if (!editing) return;
        const { id, ...input } = editing;
        start(async () => {
            const res = await saveResource("rule_sets", { ...input, title: input.title.trim(), body: input.body.trim() }, id || undefined);
            if (!toast.result(res, "บันทึกชุดกฎแล้ว เลือกใช้ตอนลงสต๊อกได้เลย")) return;
            setEditing(null);
            router.refresh();
        });
    }

    async function remove(rule: RuleSet) {
        const usage = await premiumRuleUsage(rule.id);
        if (!usage.ok) return void toast.error(usage.message);
        const ok = await confirm({
            title: `ลบกฎ "${rule.title}"?`,
            description: usage.data.length
                ? `กฎนี้จะถูกนำออกจาก ${usage.data.length} แพ็กเกจ ได้แก่ ${usage.data.join(", ")}`
                : "สต๊อกที่ลงไปแล้วยังมีข้อความกฎเดิม",
            confirmText: "ลบ",
            danger: true,
        });
        if (!ok) return;
        start(async () => {
            if (toast.result(await deleteResource("rule_sets", rule.id), "ลบชุดกฎแล้ว")) router.refresh();
        });
    }

    if (!editing)
        return (
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                        ตั้งกฎไว้ที่นี่ครั้งเดียว แล้วเลือกชื่อกฎตอนลงสต๊อก ไม่ต้องพิมพ์ใหม่
                    </p>
                    <Button size="sm" onClick={() => setEditing(EMPTY)}>
                        <Plus aria-hidden="true" /> เพิ่มกฎใหม่
                    </Button>
                </div>
                {rules.length === 0 && (
                    <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">ยังไม่มีชุดกฎ กด «เพิ่มกฎใหม่» เพื่อเริ่ม</p>
                )}
                <ul className="grid gap-3 md:grid-cols-2">
                    {rules.map((r) => (
                        <li
                            key={r.id}
                            aria-label={r.title}
                            className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <p className="min-w-0 font-medium break-words">{r.title}</p>
                                <StatusToggle
                                    size="sm"
                                    checked={r.active}
                                    onLabel="ใช้งาน"
                                    offLabel="ปิดอยู่"
                                    onToggle={(next) => toggleResource("rule_sets", r.id, "active", next)}
                                />
                            </div>
                            <p className="line-clamp-4 text-sm break-words whitespace-pre-line text-muted-foreground">{r.body}</p>
                            <div className="mt-auto flex flex-wrap gap-2 pt-1">
                                <Button size="sm" variant="soft" onClick={() => setEditing(r)}>
                                    <Pencil aria-hidden="true" /> แก้ไข
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setEditing({ ...r, id: "", title: `${r.title.slice(0, 110)} (สำเนา)` })}
                                >
                                    <Copy aria-hidden="true" /> คัดลอก
                                </Button>
                                <Button size="sm" variant="ghost" disabled={pending} onClick={() => void remove(r)}>
                                    <Trash2 aria-hidden="true" /> ลบ
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        );

    return (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
            <form
                className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm"
                onSubmit={(e) => {
                    e.preventDefault();
                    save();
                }}
            >
                <label className="flex flex-col gap-1 text-sm">
                    ชื่อกฎ (ใช้เลือกตอนลงสต๊อก)
                    <Input
                        value={editing.title}
                        maxLength={120}
                        placeholder="เช่น กฎ Netflix จอหาร"
                        onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    ข้อความกฎ
                    <Textarea
                        rows={10}
                        maxLength={5000}
                        value={editing.body}
                        placeholder={"พิมพ์ข้อละ 1 บรรทัด เช่น\n1. ใช้ได้ 1 อุปกรณ์\n2. ห้ามเปลี่ยนรหัสผ่าน"}
                        onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    เมื่อตั้งเป็นกฎเริ่มต้นของแพ็กเกจ ให้ลูกค้าเห็น
                    <select
                        value={editing.phase}
                        onChange={(e) => setEditing({ ...editing, phase: e.target.value as RuleSet["phase"] })}
                        className="h-11 rounded-md border border-input bg-card px-3 sm:w-fit"
                    >
                        {Object.entries(PHASES).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                    <span className="text-xs text-muted-foreground">กฎที่เลือกตอนลงสต๊อก ลูกค้าเห็นพร้อมข้อมูลบัญชีหลังซื้อเสมอ</span>
                </label>
                {editing.id && (
                    <p className="text-xs text-muted-foreground">
                        แก้แล้วมีผลกับสต๊อกที่ลงใหม่ ของที่ลงไปแล้วและออเดอร์เก่ายังใช้ข้อความเดิม
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setEditing(null)}>
                        ยกเลิก
                    </Button>
                    <Button type="submit" size="sm" loading={pending} disabled={!editing.title.trim() || !editing.body.trim()}>
                        บันทึกกฎ
                    </Button>
                </div>
            </form>

            <aside className="h-fit rounded-xl bg-pastel-mint/60 p-4 text-sm">
                <h3 className="mb-2 font-medium">ตัวอย่างที่ลูกค้าเห็น</h3>
                <div className="rounded-lg bg-card p-3">
                    <p className="text-muted-foreground">กฎการใช้งาน</p>
                    <p className="break-words whitespace-pre-line">{editing.body.trim() || "—"}</p>
                </div>
            </aside>
        </div>
    );
}
