import Link from "next/link";

import SectionsManager from "@/components/features/admin/sections-manager";
import { requireStaff } from "@/lib/auth";
import { getSections, getSettings } from "@/lib/data";
import { homeChannel } from "@/lib/channels";
import { hiddenHomeSections } from "@/lib/features";
import { parseHomeDesign } from "@/lib/home-design";

export const metadata = { title: "ลำดับ Section หน้าแรก" };

export default async function SectionsPage() {
    await requireStaff("content.manage");
    const [sections, settings] = await Promise.all([getSections(), getSettings()]);
    const usesTemplate = parseHomeDesign(settings.home_design).template !== "original";
    return (
        <div className="flex max-w-2xl flex-col gap-4">
            <header>
                <h1 className="text-2xl font-semibold tracking-tight">ลำดับ Section หน้าแรก</h1>
                <p className="text-sm text-muted-foreground">เปิด/ปิด และจัดลำดับการแสดงผล — บันทึกแล้วหน้าร้านอัปเดตทันที</p>
            </header>
            <Link href="/admin/settings/home_design" className="w-fit text-sm font-medium text-primary underline underline-offset-4">
                {usesTemplate ? "จัดบล็อกเมนูลัด หมวด และสินค้าในเทมเพลตที่ใช้อยู่" : "เลือกเทมเพลตและดูตัวอย่างหน้าแรก"}
            </Link>
            {usesTemplate && (
                <p className="text-sm text-muted-foreground">
                    เทมเพลตจัดประกาศและแบนเนอร์ไว้เหนือพื้นที่สินค้า ส่วนอื่นแสดงต่อท้ายตามลำดับที่ตั้งไว้ที่นี่
                </p>
            )}
            <SectionsManager
                initial={sections.map((s) => ({ key: s.key, enabled: s.enabled, sort: s.sort }))}
                hidden={hiddenHomeSections(settings.features)}
                redirectLabel={homeChannel(settings)?.label}
                replaced={usesTemplate ? ["quick_actions", "popular_categories"] : []}
            />
        </div>
    );
}
