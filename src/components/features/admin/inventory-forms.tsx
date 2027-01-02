"use client";

import { type ComponentProps, useState } from "react";

import { stockCounterForm, stockImportForm, voidStockForm } from "@/app/actions/admin";
import { ActionForm } from "@/components/features/admin/controls";
import StructuredStockForm from "@/components/features/admin/structured-stock-form";

/**
 * ฟอร์ม "จัดการสต๊อก" ของ 1 แพ็กเกจ (/admin/inventory) สร้างเมื่อกดเปิดเท่านั้น
 *   เดิมทุกแพ็กเกจส่งฟอร์มมาพร้อมกัน หน้าหนักเกิน 1 MB เมื่อมีสินค้าเยอะ และมือถือค้างตอนเปิด
 */
export default function InventoryForms({
    variantId,
    inventory,
    template,
    available,
}: {
    variantId: string;
    /** ส่งจากสต๊อกอัตโนมัติ · ไม่ใช่ = ตั้งจำนวนเอง */
    inventory: boolean;
    template: ComponentProps<typeof StructuredStockForm>["template"] | null;
    available: number | null;
}) {
    const [opened, setOpened] = useState(false);
    return (
        <details className="mt-1" onToggle={(e) => e.currentTarget.open && setOpened(true)}>
            <summary className="w-fit cursor-pointer py-3 text-sm text-primary">จัดการสต๊อก</summary>
            {opened && (
                <div className="mt-4 grid gap-6 lg:grid-cols-2">
                    {inventory ? (
                        <>
                            {template ? (
                                <div className="space-y-4">
                                    <StructuredStockForm
                                        variantId={variantId}
                                        template={template}
                                    />
                                    <details>
                                        <summary className="cursor-pointer text-sm text-primary">
                                            นำเข้าหลายชุดด้วย CSV
                                        </summary>
                                        <ActionForm
                                            action={stockImportForm.bind(null, variantId)}
                                            submit="นำเข้า CSV"
                                            fields={[
                                                {
                                                    name: "mode",
                                                    label: "รูปแบบ",
                                                    type: "select",
                                                    options: [{ value: "csv", label: "CSV" }],
                                                },
                                                {
                                                    name: "lines",
                                                    label: "ข้อมูล CSV",
                                                    type: "textarea",
                                                    required: true,
                                                    placeholder: [
                                                        ...template.fields.map(({ key }) => key),
                                                        "account_expires_at",
                                                    ].join(","),
                                                },
                                                { name: "batch", label: "ชื่อล็อต" },
                                            ]}
                                        />
                                    </details>
                                </div>
                            ) : (
                                <ActionForm
                                    action={stockImportForm.bind(null, variantId)}
                                    submit="นำเข้า"
                                    done="นำเข้าแล้ว"
                                    fields={[
                                        {
                                            name: "mode",
                                            label: "รูปแบบ",
                                            type: "select",
                                            options: [
                                                { value: "lines", label: "ทีละบรรทัด (1 บรรทัด = 1 ชิ้น)" },
                                                {
                                                    value: "csv",
                                                    label: "CSV (คอลัมน์ secret, note, expires_at)",
                                                },
                                            ],
                                        },
                                        {
                                            name: "lines",
                                            label: "ข้อมูล",
                                            type: "textarea",
                                            placeholder: "email@x.com | password | PIN 1234",
                                            required: true,
                                        },
                                        {
                                            name: "batch",
                                            label: "ชื่อล็อต (ไม่บังคับ)",
                                            placeholder: "ล็อต ธ.ค. 69",
                                        },
                                    ]}
                                />
                            )}
                            <ActionForm
                                action={voidStockForm.bind(null, variantId)}
                                submit="ยกเลิกชิ้นที่ยังไม่ขาย"
                                done="ยกเลิกแล้ว"
                                inline
                                fields={[
                                    {
                                        name: "count",
                                        label: "จำนวน (ล่าสุดก่อน)",
                                        type: "number",
                                        required: true,
                                    },
                                ]}
                            />
                        </>
                    ) : (
                        <ActionForm
                            action={stockCounterForm.bind(null, variantId)}
                            submit="บันทึกจำนวน"
                            inline
                            fields={[
                                {
                                    name: "value",
                                    label: "จำนวนที่ขายได้ (ว่าง = ไม่จำกัด)",
                                    type: "number",
                                    defaultValue: available === null ? "" : String(available),
                                },
                            ]}
                        />
                    )}
                </div>
            )}
        </details>
    );
}
