import Link from "next/link";
import { notFound } from "next/navigation";

import StockWorkspace from "@/components/features/admin/premium/stock-workspace";
import { AdminHeader } from "@/components/features/admin/ui";
import { premiumApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { stockPackages, type StockTemplate } from "@/lib/stock-packages";
import { cn } from "@/lib/utils";

export const metadata = { title: "จัดการสต๊อกสินค้า" };

/**
 * จัดการสต๊อกของสินค้า 1 ตัว (เข้าจากปุ่ม «จัดการสต๊อกสินค้า» ใน product-editor.tsx / product-list.tsx)
 *   บน: ฟอร์มลงบัญชี/ลิงก์ (stock-intake.tsx) · ล่าง: ตารางสต๊อกทีละชิ้นของแพ็กเกจที่เลือก (stock-table.tsx)
 *   ?variant=<แพ็กเกจ> → ข้อมูลจาก API /admin/premium/*
 */
export default async function ProductStock({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ variant?: string }>;
}) {
    const staff = await requireStaff("inventory.manage");
    const [{ id }, q] = await Promise.all([params, searchParams]);
    const variants = (await premiumApi.variants()).filter((v) => v.product_id === id);
    const variant = variants.find((v) => v.id === q.variant) ?? variants[0];
    if (!variant) notFound();
    const setup = await premiumApi.variantSetup(variant.id);
    const templates = setup.templates as StockTemplate[];
    const packages = stockPackages(variants, templates, id);
    const rules = setup.rules.filter((r) => r.active);
    const canManage = staff.permissions.has("products.manage");

    return (
        <div className="mx-auto w-full max-w-6xl">
            <AdminHeader
                title="เพิ่มข้อมูลเข้าสต๊อก"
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
            <StockWorkspace
                packages={packages}
                variantId={variant.id}
                productId={id}
                templates={templates}
                rules={rules}
                canManage={canManage}
            />
        </div>
    );
}
