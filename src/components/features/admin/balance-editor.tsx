"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { setCustomerBalance } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirm, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import { thb } from "./ui";

/**
 * ตั้งยอดเงินลูกค้า (หน้า /admin/customers/[id] และแผงจัดการในหน้ารายชื่อ member-manage.tsx) → server action setCustomerBalance → API wallet_set
 * กรอก "ยอดเงินใหม่" ช่องเดียว ระบบคำนวณเองว่าเพิ่มหรือหัก (ไม่ต้องเลือกประเภท)
 * ส่ง "ยอดที่เห็นตอนเปิดหน้า" ไปด้วย → ถ้ายอดจริงเปลี่ยนระหว่างแก้ API ตอบ balance_changed ไม่ตั้งทับ
 * หน้า page.tsx ใส่ key = ยอดปัจจุบัน → บันทึกแล้วคอมโพเนนต์เริ่มใหม่ด้วยยอดล่าสุด
 */
const QUICK = [50, 100, 500, -100]; // ปุ่มลัด (บาท) บวก/ลบจากยอดในช่อง

export default function BalanceEditor({
    customerId,
    balanceSatang,
    onSettled,
}: {
    customerId: string;
    balanceSatang: number;
    /** เรียกหลังบันทึกเสร็จ หรือเมื่อยอดจริงเปลี่ยนไปแล้ว (แผงจัดการใน member-manage.tsx ใช้โหลดยอดล่าสุด) */
    onSettled?: () => void;
}) {
    const router = useRouter();
    const uid = useId();
    const [value, setValue] = useState((balanceSatang / 100).toString());
    const [credit, setCredit] = useState(false);
    const [note, setNote] = useState("");
    const [pending, start] = useTransition();

    const parsed = Number(value);
    const valid = value.trim() !== "" && Number.isFinite(parsed) && parsed >= 0;
    const target = valid ? Math.round(parsed * 100) : balanceSatang;
    const diff = target - balanceSatang;
    const isCredit = credit && diff > 0; // คืนเครดิตนับเฉพาะตอนเพิ่มเงิน

    function bump(baht: number) {
        const base = valid ? parsed : balanceSatang / 100;
        setValue(String(Math.max(0, Math.round((base + baht) * 100) / 100)));
    }

    async function save() {
        if (!valid || diff === 0 || pending) return;
        const action = diff > 0 ? (isCredit ? "คืนเครดิต" : "เพิ่มเงิน") : "หักเงิน";
        const ok = await confirm({
            title: `ยืนยัน${action} ${diff > 0 ? "+" : ""}${thb(Math.abs(diff))}`,
            description: `ยอดเงินจะเปลี่ยนจาก ${thb(balanceSatang)} เป็น ${thb(target)} · บันทึกในประวัติกระเป๋าเงินของลูกค้า`,
            confirmText: "บันทึกยอดเงิน",
            cancelText: "กลับไปแก้ไข",
        });
        if (!ok) return;
        start(async () => {
            const r = await setCustomerBalance(customerId, {
                set_satang: target,
                expected_satang: balanceSatang,
                credit: isCredit,
                note: note.trim() || undefined,
            });
            if (!r.ok) {
                toast.error(r.message);
                if (r.code === "balance_changed") onSettled?.();
                return;
            }
            toast.success(`บันทึกแล้ว · ยอดเงินคงเหลือ ${thb(r.data.balance_satang)}`);
            onSettled?.();
            router.refresh();
        });
    }

    return (
        <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
                e.preventDefault();
                void save();
            }}
        >
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
                <div>
                    <p className="text-xs text-muted-foreground">ยอดเงินตอนนี้</p>
                    <p className="font-display text-2xl font-semibold leading-snug tabular-nums text-primary">
                        {thb(balanceSatang)}
                    </p>
                </div>
                {/* พรีวิวส่วนต่าง: สีบอกเพิ่ม/หัก + มีคำกำกับเสมอ (ไม่ใช้สีอย่างเดียว) */}
                <p
                    role="status"
                    className={cn(
                        "pb-1 text-sm font-medium tabular-nums",
                        !valid
                            ? "text-destructive"
                            : diff > 0
                              ? "text-success"
                              : diff < 0
                                ? "text-destructive"
                                : "text-muted-foreground",
                    )}
                >
                    {!valid
                        ? "กรอกยอดเงินเป็นตัวเลข 0 ขึ้นไป"
                        : diff === 0
                          ? "ยังไม่มีการเปลี่ยนแปลง"
                          : `${diff > 0 ? (isCredit ? "คืนเครดิต" : "เพิ่ม") : "หัก"} ${diff > 0 ? "+" : ""}${thb(Math.abs(diff))} → ${thb(target)}`}
                </p>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${uid}-amount`}>
                    ยอดเงินใหม่ (บาท)
                    <span className="ms-0.5 text-destructive" aria-hidden="true">
                        *
                    </span>
                    <span className="sr-only"> (จำเป็น)</span>
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        id={`${uid}-amount`}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        required
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        className="w-40 tabular-nums"
                    />
                    {QUICK.map((b) => (
                        <button
                            key={b}
                            type="button"
                            onClick={() => bump(b)}
                            className="h-9 rounded-full border border-border bg-card px-3 text-sm tabular-nums shadow-sm transition hover:border-primary/50 hover:text-primary"
                        >
                            {b > 0 ? `+${b}` : `−${-b}`}
                        </button>
                    ))}
                </div>
            </div>

            <label
                className={cn(
                    "flex items-center gap-2 text-sm",
                    diff > 0 ? "cursor-pointer" : "cursor-not-allowed opacity-50",
                )}
            >
                <input
                    type="checkbox"
                    className="size-4"
                    checked={credit}
                    disabled={diff <= 0}
                    onChange={(e) => setCredit(e.target.checked)}
                />
                นับเป็น &quot;คืนเครดิต&quot;
                <span className="text-xs text-muted-foreground">(ประวัติจะขึ้นว่าคืนเครดิต · ใช้ได้ตอนเพิ่มเงิน)</span>
            </label>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${uid}-note`}>
                    หมายเหตุ <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span>
                </Label>
                <Input
                    id={`${uid}-note`}
                    value={note}
                    maxLength={300}
                    placeholder="เว้นว่างได้"
                    onChange={(e) => setNote(e.target.value)}
                />
            </div>

            <div>
                <Button type="submit" size="sm" loading={pending} disabled={!valid || diff === 0}>
                    บันทึกยอดเงิน
                </Button>
            </div>
        </form>
    );
}
