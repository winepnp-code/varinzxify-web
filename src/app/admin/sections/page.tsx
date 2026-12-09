import SectionsManager from "@/components/features/admin/sections-manager";
import { requireStaff } from "@/lib/auth";
import { getSections } from "@/lib/data";

export const metadata = { title: "ลำดับ Section หน้าแรก" };

export default async function SectionsPage() {
    await requireStaff("content.manage");
    const sections = await getSections();
    return (
        <div className="flex max-w-2xl flex-col gap-4">
            <h1 className="text-3xl">ลำดับ Section หน้าแรก</h1>
            <p className="text-muted-foreground">เปิด/ปิด และจัดลำดับการแสดงผล — บันทึกแล้วหน้าร้านอัปเดตทันที</p>
            <SectionsManager initial={sections.map((s) => ({ key: s.key, enabled: s.enabled, sort: s.sort }))} />
        </div>
    );
}
