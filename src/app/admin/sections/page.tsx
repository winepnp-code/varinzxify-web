import SectionsManager from "@/components/features/admin/sections-manager";
import { requireStaff } from "@/lib/auth";
import { getSections, getSettings } from "@/lib/data";
import { homeChannel } from "@/lib/channels";
import { hiddenHomeSections } from "@/lib/features";

export const metadata = { title: "ลำดับ Section หน้าแรก" };

export default async function SectionsPage() {
    await requireStaff("content.manage");
    const [sections, settings] = await Promise.all([getSections(), getSettings()]);
    return (
        <div className="flex max-w-2xl flex-col gap-4">
            <header>
                <h1 className="text-2xl font-semibold tracking-tight">ลำดับ Section หน้าแรก</h1>
                <p className="text-sm text-muted-foreground">เปิด/ปิด และจัดลำดับการแสดงผล — บันทึกแล้วหน้าร้านอัปเดตทันที</p>
            </header>
            <SectionsManager
                initial={sections.map((s) => ({ key: s.key, enabled: s.enabled, sort: s.sort }))}
                hidden={hiddenHomeSections(settings.features)}
                redirectLabel={homeChannel(settings)?.label}
            />
        </div>
    );
}
