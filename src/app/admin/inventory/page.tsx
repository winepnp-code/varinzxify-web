import { stockCounterForm, stockImportForm, voidStockForm } from "@/app/actions/admin";
import { ActionForm } from "@/components/features/admin/controls";
import StructuredStockForm from "@/components/features/admin/structured-stock-form";
import { AdminHeader, StatusBadge } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "สต๊อก" };
const MODE: Record<string, string> = { inventory: "อัตโนมัติจากสต๊อก", manual: "แอดมินส่งเอง", provider: "API ผู้ให้บริการ" };

export default async function AdminInventory() {
    await requireStaff("inventory.manage");
    const rows = await adminApi.inventory();
    const low = rows.filter((r) => r.active && r.available !== null && r.available <= r.low_stock_threshold);
    return (
        <>
            <AdminHeader
                title="สต๊อกและนำเข้าข้อมูล"
                subtitle="ข้อมูลบัญชี/โค้ดถูกเข้ารหัส AES-256-GCM ก่อนบันทึก · ระบบจองสต๊อกตอนสั่งซื้อ และคืนอัตโนมัติเมื่อหมดเวลาชำระ"
            />
            {low.length > 0 && (
                <p role="alert" className="mb-4 rounded-xl bg-pastel-peach p-4 text-sm">
                    สินค้าใกล้หมด {low.length} แพ็กเกจ:{" "}
                    {low.map((r) => `${r.product_name} · ${r.variant_name} (${r.available})`).join(", ")}
                </p>
            )}
            <ul className="flex flex-col gap-3">
                {rows.map((r) => (
                    <li key={r.variant_id} className="rounded-2xl border border-border bg-card shadow-sm p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="font-medium">
                                    {r.product_name} · {r.variant_name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {MODE[r.delivery_mode]} {!r.active && "· ปิดขาย"}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2 text-sm">
                                <StatusBadge
                                    value={
                                        r.available === null
                                            ? "active"
                                            : r.available <= r.low_stock_threshold
                                              ? "out_of_stock"
                                              : "active"
                                    }
                                    label={`พร้อมขาย ${r.available ?? "ไม่จำกัด"}`}
                                />
                                <StatusBadge value="processing" label={`จองอยู่ ${r.reserved}`} />
                                <StatusBadge value="draft" label={`ส่งแล้ว ${r.delivered}`} />
                            </div>
                        </div>
                        <details className="mt-1">
                            <summary className="w-fit cursor-pointer py-3 text-sm text-primary">จัดการสต๊อก</summary>
                            <div className="mt-4 grid gap-6 lg:grid-cols-2">
                                {r.delivery_mode === "inventory" ? (
                                    <>
                                        {r.delivery_template ? (
                                            <div className="space-y-4">
                                                <StructuredStockForm
                                                    variantId={r.variant_id}
                                                    template={r.delivery_template}
                                                />
                                                <details>
                                                    <summary className="cursor-pointer text-sm text-primary">
                                                        นำเข้าหลายชุดด้วย CSV
                                                    </summary>
                                                    <ActionForm
                                                        action={stockImportForm.bind(null, r.variant_id)}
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
                                                                    ...r.delivery_template.fields.map(({ key }) => key),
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
                                                action={stockImportForm.bind(null, r.variant_id)}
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
                                            action={voidStockForm.bind(null, r.variant_id)}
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
                                        action={stockCounterForm.bind(null, r.variant_id)}
                                        submit="บันทึกจำนวน"
                                        inline
                                        fields={[
                                            {
                                                name: "value",
                                                label: "จำนวนที่ขายได้ (ว่าง = ไม่จำกัด)",
                                                type: "number",
                                                defaultValue: r.available === null ? "" : String(r.available),
                                            },
                                        ]}
                                    />
                                )}
                            </div>
                        </details>
                    </li>
                ))}
            </ul>
        </>
    );
}
