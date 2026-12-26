"use client";

import { BookmarkPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { saveResource } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Modal, toast } from "@/components/ui/overlay";

export interface RuleForm {
    id: string;
    title: string;
    body: string;
}

/**
 * ช่อง «หมายเหตุ» = กฎการใช้งานที่ลูกค้าเห็นหลังซื้อ (ใช้ใน stock-intake.tsx และ set-editor.tsx)
 *   เลือกแม่ฟอร์มจากคลังกฎ (rule_sets) → เติมข้อความให้ แก้ต่อได้ · เว้นว่าง = ใช้กฎเดิมของแพ็กเกจ
 *   «บันทึกเป็นแม่ฟอร์มใหม่» → API POST /admin/r/rule_sets (ต้องมีสิทธิ์จัดการสินค้า)
 */
export default function RuleNote({
    value,
    onChange,
    rules,
    canSave,
}: {
    value: string;
    onChange: (note: string) => void;
    rules: RuleForm[];
    canSave: boolean;
}) {
    const router = useRouter();
    const id = useId();
    const [title, setTitle] = useState<string | null>(null);
    const [pending, start] = useTransition();
    // แม่ฟอร์มที่ข้อความตรงกับที่กรอกอยู่ · แก้ข้อความแล้ว = "เขียนเอง"
    const picked = value ? (rules.find((r) => r.body.trim() === value.trim())?.id ?? "custom") : "";

    function saveRule() {
        start(async () => {
            const res = await saveResource("rule_sets", { title: title!.trim(), body: value.trim(), phase: "after", active: true });
            toast.result(res, "บันทึกแม่ฟอร์มแล้ว เลือกใช้ครั้งต่อไปได้เลย");
            if (!res.ok) return;
            setTitle(null);
            router.refresh();
        });
    }

    return (
        <div className="flex flex-col gap-2 text-sm">
            <label htmlFor={`${id}-note`}>หมายเหตุ</label>
            <Textarea
                id={`${id}-note`}
                rows={4}
                maxLength={5000}
                value={value}
                placeholder="ลูกค้าจะเห็นหลังซื้อ · เว้นว่าง = ใช้กฎเดิมของตัวเลือกนี้"
                onChange={(e) => onChange(e.target.value)}
            />
            <select
                aria-label="กฎสำเร็จรูป"
                value={picked}
                onChange={(e) => onChange(rules.find((r) => r.id === e.target.value)?.body ?? "")}
                className="h-10 w-full rounded-md border border-input bg-card px-2 text-muted-foreground sm:w-fit sm:max-w-full"
            >
                <option value="">เลือกกฎสำเร็จรูป (ไม่บังคับ)</option>
                {picked === "custom" && <option value="custom">เขียนเอง</option>}
                {rules.map((r) => (
                    <option key={r.id} value={r.id}>
                        {r.title}
                    </option>
                ))}
            </select>
            {canSave && picked === "custom" && value.trim() && (
                <Button size="sm" variant="ghost" className="w-fit" onClick={() => setTitle("")}>
                    <BookmarkPlus aria-hidden="true" /> บันทึกเป็นแม่ฟอร์มใหม่
                </Button>
            )}
            <Modal
                open={title !== null}
                onOpenChange={(o) => !o && setTitle(null)}
                title="บันทึกเป็นแม่ฟอร์มใหม่"
                description="แก้แม่ฟอร์มภายหลังไม่กระทบสต๊อกที่ลงไปแล้ว"
                footer={
                    <Button loading={pending} disabled={!title?.trim()} onClick={saveRule}>
                        บันทึกแม่ฟอร์ม
                    </Button>
                }
            >
                <label className="flex flex-col gap-1 text-sm">
                    ชื่อแม่ฟอร์ม
                    <Input value={title ?? ""} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
                </label>
            </Modal>
        </div>
    );
}
