import Link from "next/link";
import { notFound } from "next/navigation";

import StockIntake from "@/components/features/admin/premium/stock-intake";
import UnitsList, { type SetRow } from "@/components/features/admin/premium/units-list";
import { AdminHeader } from "@/components/features/admin/ui";
import { premiumApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { stockPackages, type StockTemplate } from "@/lib/stock-packages";
import { cn } from "@/lib/utils";

export const metadata = { title: "จัดการสต๊อกสินค้า" };

/**
 * จัดการสต๊อกของสินค้า 1 ตัว (เข้าจากปุ่ม «จัดการสต๊อกสินค้า» ใน product-editor.tsx / product-list.tsx)
 *   บน: ฟอร์มลงบัญชี/ลิงก์ (stock-intake.tsx) · ล่าง: สต๊อกที่ลงไว้ของแพ็กเกจที่เลือก (units-list.tsx)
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
    const [setup, units] = await Promise.all([
        premiumApi.variantSetup(variant.id),
        premiumApi.units({ variant: variant.id }),
    ]);
    const templates = setup.templates as StockTemplate[];
    const packages = stockPackages(variants, templates, id);
    const fields = packages.find((p) => p.id === variant.id)?.fields;
    const rules = setup.rules.filter((r) => r.active);
    const canManage = staff.permissions.has("products.manage");

    return (
        <div className="mx-auto w-full max-w-4xl">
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
            <StockIntake
                packages={packages}
                variantId={variant.id}
                productId={id}
                templates={templates}
                rules={rules}
                canManage={canManage}
            />
            {fields && (
                <section className="mt-8">
                    <h2 className="mb-3 text-lg font-semibold">สต๊อกที่ลงไว้ · {variant.name}</h2>
                    {units.sets.length ? (
                        <UnitsList
                            key={variant.id}
                            sets={units.sets as unknown as SetRow[]}
                            fields={fields}
                            rules={rules}
                            canManage={canManage}
                        />
                    ) : (
                        <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
                            ยังไม่มีสต๊อก กรอกฟอร์มด้านบนแล้วกดบันทึก
                        </p>
                    )}
                </section>
            )}
        </div>
    );
}
