import CentralPrices from "@/components/features/admin/central-prices";
import { AdminHeader } from "@/components/features/admin/ui";
import { fontApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "ราคากลางฟอนต์" };

/**
 * ราคากลางต่อประเภทใบอนุญาต: กรอกทุกประเภทในหน้าเดียว บันทึกทีเดียว
 * ← API GET/PUT /admin/fonts/central/prices (varinzxify-api/src/modules/fonts/font.prices.ts)
 * ฟอนต์ที่ใช้ราคากลางเปลี่ยนตามทันที · ฟอนต์ที่ติ๊ก "ตั้งราคาเอง" ไม่เปลี่ยน (font-manager.tsx)
 */
export default async function AdminFontPrices() {
    await requireStaff("products.manage");
    const rows = await fontApi.centralPrices();
    return (
        <>
            <AdminHeader
                title="ราคากลาง"
                subtitle="ตั้งครั้งเดียว ทุกฟอนต์ใช้ราคานี้ · แก้แล้วเปลี่ยนตามทั้งหมดทันที (ยกเว้นฟอนต์ที่ติ๊ก «ตั้งราคาเอง»)"
            />
            <CentralPrices rows={rows} />
        </>
    );
}
