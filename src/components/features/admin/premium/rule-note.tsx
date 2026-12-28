"use client";

import { BookmarkPlus } from "lucide-react";
import Link from "next/link";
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
 * ช่อง «กฎการใช้งาน» ที่ลูกค้าเห็นหลังซื้อ (ใช้ใน stock-intake.tsx และ set-editor.tsx)
 *   เลือกชุดกฎที่ตั้งไว้ในแท็บ «กฎการใช้งาน» (rule-editor.tsx) → เติมข้อความให้ แก้ต่อได้ · เว้นว่าง = ใช้กฎเดิมของแพ็กเกจ
 *   «บันทึกเป็นชุดกฎใหม่» → API POST /admin/r/rule_sets (ต้องมีสิทธิ์จัดการสินค้า)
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
    // ชุดกฎที่ข้อความตรงกับที่กรอกอยู่ · แก้ข้อความแล้ว = "เขียนเอง"
    const picked = value ? (rules.find((r) => r.body.trim() === value.trim())?.id ?? "custom") : "";

    function saveRule() {
        start(async () => {
            const res = await saveResource("rule_sets", { title: title!.trim(), body: value.trim(), phase: "after", active: true });
            toast.result(res, "บันทึกชุดกฎแล้ว เลือกใช้ครั้งต่อไปได้เลย");
            if (!res.ok) return;
            setTitle(null);
            router.refresh();
        });
    }

    return (
        <div className="flex flex-col gap-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={`${id}-rule`}>กฎการใช้งาน</label>
                {canSave && (
                    // เปิดแท็บใหม่ ข้อมูลที่กรอกค้างไว้จึงไม่หาย · กลับมาแท็บนี้แล้วดึงรายการกฎล่าสุด
                    <Link
                        href="/admin/premium?tab=rules"
                        target="_blank"
                        className="text-primary hover:underline"
                        onClick={() => window.addEventListener("focus", () => router.refresh(), { once: true })}
                    >
                        เพิ่ม/แก้กฎ
                    </Link>
                )}
            </div>
            <select
                id={`${id}-rule`}
                value={picked}
                onChange={(e) => onChange(rules.find((r) => r.id === e.target.value)?.body ?? "")}
                className="h-12 w-full rounded-md border border-input bg-card px-3 text-base md:text-[15px]"
            >
                <option value="">ใช้กฎเริ่มต้นของแพ็กเกจ</option>
                {picked === "custom" && <option value="custom">เขียนเอง</option>}
                {rules.map((r) => (
                    <option key={r.id} value={r.id}>
                        {r.title}
                    </option>
                ))}
            </select>
            <Textarea
                aria-label="ข้อความกฎ"
                rows={4}
                maxLength={5000}
                value={value}
                placeholder="เลือกกฎด้านบน หรือพิมพ์เองเฉพาะรอบนี้ · ลูกค้าเห็นหลังซื้อ"
                onChange={(e) => onChange(e.target.value)}
            />
            {canSave && picked === "custom" && value.trim() && (
                <Button size="sm" variant="ghost" className="w-fit" onClick={() => setTitle("")}>
                    <BookmarkPlus aria-hidden="true" /> บันทึกเป็นชุดกฎใหม่
                </Button>
            )}
            <Modal
                open={title !== null}
                onOpenChange={(o) => !o && setTitle(null)}
                title="บันทึกเป็นชุดกฎใหม่"
                description="แก้ชุดกฎภายหลังไม่กระทบสต๊อกที่ลงไปแล้ว"
                footer={
                    <Button loading={pending} disabled={!title?.trim()} onClick={saveRule}>
                        บันทึกชุดกฎ
                    </Button>
                }
            >
                <label className="flex flex-col gap-1 text-sm">
                    ชื่อชุดกฎ
                    <Input value={title ?? ""} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
                </label>
            </Modal>
        </div>
    );
}
