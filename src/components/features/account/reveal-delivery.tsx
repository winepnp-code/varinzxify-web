"use client";

import { Copy, Eye, EyeOff } from "lucide-react";
import { useState, useTransition } from "react";

import { revealDelivery } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";

/** ข้อมูลบัญชีถอดรหัสเมื่อกดดูเท่านั้น และไม่เก็บไว้ในหน้าเว็บ/แคช */
export default function RevealDelivery({ orderItemId }: { orderItemId: string }) {
    const [units, setUnits] = useState<{ text: string; fields: { label: string; value: string }[] }[] | null>(null);
    const [pending, start] = useTransition();

    async function copy(text: string) {
        try {
            await navigator.clipboard.writeText(text);
            toast.success("คัดลอกแล้ว");
        } catch {
            toast.error("คัดลอกไม่สำเร็จ กรุณาเลือกข้อความแล้วคัดลอกเอง");
        }
    }

    if (units) {
        return (
            <div className="flex flex-col gap-2 rounded-xl bg-pastel-mint/60 p-4">
                {units.length ? (
                    units.map((unit, i) => (
                        <div key={i} className="space-y-3 rounded-xl border border-border bg-card p-3">
                            {units.length > 1 && <p className="text-sm font-medium">ชุดที่ {i + 1}</p>}
                            {unit.fields.length > 0 ? (
                                <dl className="divide-y divide-border">
                                    {unit.fields
                                        .filter(({ value }) => value)
                                        .map(({ label, value }, index) => (
                                            <div
                                                key={index}
                                                className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                                            >
                                                <div className="min-w-0">
                                                    <dt className="text-muted-foreground">{label}</dt>
                                                    <dd className="select-all break-all whitespace-pre-wrap">
                                                        {value}
                                                    </dd>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    aria-label={`คัดลอก${label}`}
                                                    onClick={() => void copy(value)}
                                                >
                                                    <Copy aria-hidden="true" /> คัดลอก
                                                </Button>
                                            </div>
                                        ))}
                                </dl>
                            ) : null}
                            <pre className="select-all whitespace-pre-wrap break-all rounded-lg bg-muted p-3 font-sans text-sm">
                                {unit.text}
                            </pre>
                            <Button type="button" variant="soft" size="sm" onClick={() => void copy(unit.text)}>
                                <Copy aria-hidden="true" /> {unit.fields.length ? "คัดลอกตามแบบฟอร์ม" : "คัดลอกข้อความ"}
                            </Button>
                        </div>
                    ))
                ) : (
                    <p className="text-sm">ทีมงานส่งข้อมูลการใช้งานทางอีเมลแล้ว</p>
                )}
                <Button variant="ghost" size="sm" className="w-fit" onClick={() => setUnits(null)}>
                    <EyeOff aria-hidden="true" />
                    ซ่อน
                </Button>
            </div>
        );
    }
    return (
        <Button
            variant="soft"
            size="sm"
            className="w-fit"
            loading={pending}
            onClick={() =>
                start(async () => {
                    const res = await revealDelivery(orderItemId);
                    if (res.ok) setUnits(res.data.units ?? res.data.secrets.map((text) => ({ text, fields: [] })));
                    else toast.error(res.message);
                })
            }
        >
            {pending ? null : <Eye aria-hidden="true" />}
            ดูข้อมูลการใช้งาน
        </Button>
    );
}
