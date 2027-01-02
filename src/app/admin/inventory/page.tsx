import InventoryForms from "@/components/features/admin/inventory-forms";
import { AdminHeader, StatusBadge } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { staffData } from "@/lib/auth";

export const metadata = { title: "สต๊อก" };
const MODE: Record<string, string> = { inventory: "อัตโนมัติจากสต๊อก", manual: "แอดมินส่งเอง", provider: "API ผู้ให้บริการ" };

export default async function AdminInventory() {
    const rows = await staffData("inventory.manage", adminApi.inventory());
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
                        <InventoryForms
                            variantId={r.variant_id}
                            inventory={r.delivery_mode === "inventory"}
                            template={r.delivery_template}
                            available={r.available}
                        />
                    </li>
                ))}
            </ul>
        </>
    );
}
