import Link from "next/link";
import { notFound } from "next/navigation";

import StockTable from "@/components/features/admin/premium/stock-table";
import { AdminHeader } from "@/components/features/admin/ui";
import { premiumApi } from "@/lib/api/endpoints";
import { requireStaff, staffData } from "@/lib/auth";
import { stockPackages, type StockTemplate } from "@/lib/stock-packages";
import { cn } from "@/lib/utils";

export const metadata = { title: "จัดการสต๊อกสินค้า" };

/**
 * ตารางสต๊อกของสินค้า 1 ตัว (เข้าจากปุ่ม «จัดการสต๊อกสินค้า» ใน product-editor.tsx / product-list.tsx)
 *   เปิดมาเจอตารางก่อน (stock-table.tsx) · ปุ่ม «เพิ่มสต๊อก» → หน้าฟอร์ม ./add
 *   ?variant=<แพ็กเกจ> · &new=1 = เพิ่งบันทึกจากหน้าฟอร์ม → เรียงของที่เพิ่งลงขึ้นก่อน
 */
export default async function ProductStock({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ variant?: string; new?: string }>;
}) {
    const [{ id }, q] = await Promise.all([params, searchParams]);
    // ลิงก์ที่ระบุแพ็กเกจมาแล้ว → โหลดข้อมูลแพ็กเกจพร้อมกัน ไม่รอรายการแพ็กเกจก่อน
    const early = q.variant ? premiumApi.variantSetup(q.variant) : null;
    early?.catch(() => undefined);
    const variants = (await staffData("inventory.manage", premiumApi.variants())).filter((v) => v.product_id === id);
    const staff = await requireStaff("inventory.manage");
    const variant = variants.find((v) => v.id === q.variant) ?? variants[0];
    if (!variant) notFound();
    const setup = await (early && variant.id === q.variant ? early : premiumApi.variantSetup(variant.id));
    const fields = stockPackages(variants, setup.templates as StockTemplate[], id).find((p) => p.id === variant.id)?.fields;
    const canManage = staff.permissions.has("products.manage");

    return (
        <div className="mx-auto w-full max-w-6xl">
            <AdminHeader
                title="จัดการสต๊อกสินค้า"
                subtitle={variant.product_name}
                actions={
                    canManage && (
                        <Link href={`/admin/products/${id}`} className="text-sm text-primary hover:underline">
                            ← กลับไปหน้าสินค้า
                        </Link>
                    )
                }
            />
            <nav aria-label="ตัวเลือกสินค้า" className="mb-4 flex flex-wrap gap-2">
                {variants.map((v) => (
                    <Link
                        key={v.id}
                        href={`/admin/products/${id}/stock?variant=${v.id}`}
                        scroll={false}
                        aria-current={v.id === variant.id ? "page" : undefined}
                        className={cn(
                            "rounded-full px-4 py-1.5 text-sm",
                            v.id === variant.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                        )}
                    >
                        {v.name} · เหลือ {v.available}
                    </Link>
                ))}
            </nav>
            <StockTable
                key={`${variant.id}:${q.new ?? ""}`}
                variantId={variant.id}
                name={variant.name}
                fields={fields ?? []}
                rules={setup.rules.filter((r) => r.active)}
                canManage={canManage}
                justSaved={q.new === "1"}
                addHref={`/admin/products/${id}/stock/add?variant=${variant.id}`}
            />
        </div>
    );
}
