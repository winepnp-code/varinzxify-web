import CategoryTree from "@/components/features/admin/category-tree";
import { AdminHeader } from "@/components/features/admin/ui";
import { categoryAdminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "หมวดหมู่" };

/**
 * หมวดหมู่แบบต้นไม้ (ซ้อนได้ 3 ชั้น) · ?in=<id> = กำลังดูในหมวดไหน
 * ข้อมูล/กติกา ← varinzxify-api/src/modules/categories · ฟอร์มเต็ม (รูป ไอคอน ใบกำกับ) ยังอยู่ที่ /admin/r/categories/<id>
 */
export default async function AdminCategories({ searchParams }: { searchParams: Promise<{ in?: string }> }) {
    await requireStaff("products.manage");
    const [rows, sp] = await Promise.all([categoryAdminApi.list(), searchParams]);
    const current = rows.some((r) => r.id === sp.in) ? sp.in! : null;
    return (
        <div className="max-w-5xl">
            <AdminHeader
                title="หมวดหมู่"
                subtitle="จัดหมวดซ้อนกันได้ 3 ชั้น ตั้งหมวดแนะนำหน้าแรก และส่วนลดทั้งหมวด"
            />
            <CategoryTree rows={rows} current={current} />
        </div>
    );
}
