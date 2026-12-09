"use client";

import type { DeliveryTemplate } from "@api/modules/inventory/dtos/delivery-template";
import { useRef, useTransition } from "react";

import { importStructuredStock } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";

export default function StructuredStockForm({ variantId, template }: { variantId: string; template: DeliveryTemplate }) {
    const form = useRef<HTMLFormElement>(null);
    const [pending, start] = useTransition();
    return (
        <form className="grid content-start gap-3" ref={form} onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const values = Object.fromEntries(template.fields.map(({ key }) => [key, String(data.get(`field-${key}`) ?? "")]));
            start(async () => {
                const result = await importStructuredStock(variantId, values, String(data.get("expiry") ?? ""), String(data.get("batch") ?? ""));
                if (result.ok) {
                    form.current?.reset();
                    toast.success("เพิ่มสต๊อกแล้ว");
                } else toast.error(result.message);
            });
        }}>
            {template.fields.map(({ key, label, required }) => (
                <label className="grid gap-1 text-sm" key={key}>
                    {label}
                    <Input name={`field-${key}`} required={required} maxLength={2000} autoComplete="off" />
                </label>
            ))}
            <label className="grid gap-1 text-sm">วันหมดอายุ (ถ้ามี)<Input name="expiry" type="date" /></label>
            <label className="grid gap-1 text-sm">ชื่อล็อต (ถ้ามี)<Input name="batch" maxLength={60} /></label>
            <Button type="submit" loading={pending} className="w-fit">เพิ่มสินค้า 1 ชุด</Button>
        </form>
    );
}
