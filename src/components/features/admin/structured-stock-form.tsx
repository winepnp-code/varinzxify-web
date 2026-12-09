"use client";

import type { DeliveryTemplate } from "@api/modules/inventory/dtos/delivery-template";
import { useRef, useTransition } from "react";

import { importStructuredStock } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import { PreviewRows } from "./admin-preview";

export default function StructuredStockForm({
    variantId,
    template,
}: {
    variantId: string;
    template: DeliveryTemplate;
}) {
    const form = useRef<HTMLFormElement>(null);
    const [pending, start] = useTransition();
    return (
        <form
            className="grid content-start gap-3"
            ref={form}
            onSubmit={async (event) => {
                event.preventDefault();
                if (pending) return;
                const data = new FormData(event.currentTarget);
                const values = Object.fromEntries(
                    template.fields.map(({ key }) => [key, String(data.get(`field-${key}`) ?? "")]),
                );
                const expiry = String(data.get("expiry") ?? "");
                const batch = String(data.get("batch") ?? "");
                // แสดงโครงข้อความที่จะส่งจริงโดยแทนค่าบัญชี และยังไม่เพิ่มของเข้าคิวส่งมอบ
                const sample = template.text.replace(/\{\{([a-z_][a-z0-9_]*)\}\}/g, (_, key: string) =>
                    values[key] ? `[${template.fields.find((field) => field.key === key)?.label ?? key}]` : "",
                );
                if (
                    !(await confirm({
                        title: "พรีวิวก่อนเพิ่มสินค้า 1 ชุด",
                        description: "ระบบเพิ่มสินค้าเข้าสต๊อกของแพ็กเกจนี้ ลูกค้าเห็นข้อความที่หน้ารายละเอียดคำสั่งซื้อหลังส่งมอบ",
                        confirmText: "เพิ่มสินค้า 1 ชุด",
                        cancelText: "กลับไปแก้ไข",
                        body: (
                            <PreviewRows
                                rows={[
                                    { label: "ข้อความส่งมอบ (ซ่อนข้อมูลบัญชี)", value: sample },
                                    { label: "วันหมดอายุ", value: expiry || "—" },
                                    { label: "ชื่อล็อต (หลังบ้าน)", value: batch || "—" },
                                ]}
                            />
                        ),
                    }))
                )
                    return;
                start(async () => {
                    const result = await importStructuredStock(variantId, values, expiry, batch);
                    if (result.ok) {
                        form.current?.reset();
                        toast.success("เพิ่มสต๊อกแล้ว");
                    } else toast.error(result.message);
                });
            }}
        >
            {template.fields.map(({ key, label, required }) => (
                <label className="grid gap-1 text-sm" key={key}>
                    {label}
                    <Input name={`field-${key}`} required={required} maxLength={2000} autoComplete="off" />
                </label>
            ))}
            <label className="grid gap-1 text-sm">
                วันหมดอายุ (ถ้ามี)
                <Input name="expiry" type="date" />
            </label>
            <label className="grid gap-1 text-sm">
                ชื่อล็อต (ถ้ามี)
                <Input name="batch" maxLength={60} />
            </label>
            <Button type="submit" loading={pending} className="w-fit">
                เพิ่มสินค้า 1 ชุด
            </Button>
        </form>
    );
}
