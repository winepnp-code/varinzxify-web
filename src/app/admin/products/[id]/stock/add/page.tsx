import Link from "next/link";
import { notFound } from "next/navigation";

import StockIntake from "@/components/features/admin/premium/stock-intake";
import { AdminHeader } from "@/components/features/admin/ui";
import { premiumApi } from "@/lib/api/endpoints";
import { requireStaff, staffData } from "@/lib/auth";
import { stockPackages, type StockTemplate } from "@/lib/stock-packages";

export const metadata = { title: "เพิ่มข้อมูลเข้าสต๊อก" };

/** ฟอร์มลงสต๊อก (เข้าจากปุ่ม «เพิ่มสต๊อก» ในตาราง ../page.tsx) · บันทึกครบแล้วกลับไปที่ตาราง */
export default async function AddStock({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ variant?: string }>;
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
    const templates = setup.templates as StockTemplate[];
    const table = `/admin/products/${id}/stock`;

    return (
        <div className="mx-auto w-full max-w-6xl">
            <AdminHeader
                title="เพิ่มข้อมูลเข้าสต๊อก"
                subtitle={variant.product_name}
                actions={
                    <Link href={`${table}?variant=${variant.id}`} className="text-sm text-primary hover:underline">
                        ← กลับไปตารางสต๊อก
                    </Link>
                }
            />
            <StockIntake
                packages={stockPackages(variants, templates, id)}
                variantId={variant.id}
                productId={id}
                templates={templates}
                rules={setup.rules.filter((r) => r.active)}
                canManage={staff.permissions.has("products.manage")}
                doneHref={table}
            />
        </div>
    );
}
