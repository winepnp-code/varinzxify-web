import Link from "next/link";

import FontManager from "@/components/features/admin/font-manager";
import { AdminHeader } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "เพิ่มฟอนต์" };

/**
 * เพิ่มฟอนต์ใหม่ → บันทึกแล้วกลับหน้าฟอนต์ทั้งหมด หรือเลือกอัปไฟล์ต่อ (font-manager.tsx)
 * เครือ ← /admin/r/font_families (หมวดชนิดฟอนต์) · ประเภทใบอนุญาต ← /admin/r/font_license_tiers
 */
export default async function AdminFontNew() {
    await requireStaff("products.manage");
    const [cats, tierRows] = await Promise.all([
        adminApi.resources("font_families", { pageSize: 100 }),
        adminApi.resources("font_license_tiers", { pageSize: 50 }).catch(() => ({ items: [] })),
    ]);
    const families = cats.items
        .map((c) => ({ value: String(c.id), label: String(c.name) }));
    const tiers = tierRows.items
        .filter((t) => t.active !== false)
        .sort((a, b) => Number(a.sort ?? 0) - Number(b.sort ?? 0))
        .map((t) => ({
            code: String(t.code),
            name: String(t.name),
            emoji: t.emoji ? String(t.emoji) : null,
            recommended: t.recommended === true,
            // ราคากลาง (ตั้งที่ ประเภทใบอนุญาต) → ฟอนต์ใหม่ใช้ราคานี้อัตโนมัติ
            default_price_satang: t.default_price_satang ? Number(t.default_price_satang) : null,
            default_original_satang: t.default_original_satang ? Number(t.default_original_satang) : null,
            default_reseller_satang: t.default_reseller_satang ? Number(t.default_reseller_satang) : null,
        }));
    return (
        <>
            <AdminHeader
                title="เพิ่มฟอนต์"
                subtitle="บันทึกเพื่อกลับไปหน้าฟอนต์ทั้งหมด หรือเลือกอัปไฟล์ต่อได้ทันที"
                actions={
                    <Link href="/admin/fonts" className="text-sm text-primary hover:underline">
                        ← ฟอนต์ทั้งหมด
                    </Link>
                }
            />
            <div className="max-w-3xl">
                <FontManager tiers={tiers} families={families} />
            </div>
        </>
    );
}
