import { resolveMenu } from "@/components/features/admin/admin-menu";
import HelpList, { type HelpEntry } from "@/components/features/admin/help-list";
import { pageGuide } from "@/components/features/admin/page-guides";
import { AdminHeader } from "@/components/features/admin/ui";
import { requireStaff } from "@/lib/auth";
import { channelOn } from "@/lib/channels";
import { getSettings } from "@/lib/data";

export const metadata = { title: "คู่มือการใช้งาน" };

/**
 * หน้ารวมคู่มือหลังบ้าน (/admin/help)
 * รายการหน้า = เมนูตามสิทธิ์ของคนที่เปิด (admin-menu.ts resolveMenu) · เนื้อหาคู่มือ ← page-guides.ts
 * ค้นหา/แสดงผลอยู่ใน help-list.tsx · ฉบับไฟล์: varinzxify-client/docs/USER_GUIDE.md
 */
export default async function AdminHelp() {
    const [actor, settings] = await Promise.all([requireStaff(), getSettings()]);
    const groups = resolveMenu(
        (p) => actor.permissions.has(p),
        (k) => channelOn(settings, k),
        () => 0,
    );
    // แตกเมนูที่มีแท็บเป็นหน้าย่อย แล้วจับคู่กับคู่มือของแต่ละหน้า
    const entries: HelpEntry[] = groups.flatMap(({ label: group, items }) =>
        items.flatMap((item) => {
            if (item.soon || !item.href) return [];
            const pages = item.tabs.length
                ? item.tabs.map((t) => ({ href: t.href, label: `${item.label} · ${t.label}` }))
                : [{ href: item.href, label: item.label }];
            return pages.map((page) => ({ ...page, group, guide: pageGuide(page.href) ?? null }));
        }),
    );

    return (
        <div className="max-w-5xl">
            <AdminHeader title="คู่มือการใช้งาน" subtitle="วิธีใช้แต่ละหน้าและหมายเหตุสำคัญ · ทุกหน้ายังมีกล่อง «วิธีใช้หน้านี้» ด้านบนด้วย" />
            <section className="mb-6 rounded-2xl border border-border bg-card p-4 text-sm shadow-sm">
                <h2 className="mb-2 font-medium">เริ่มต้นร้านใหม่ 5 ขั้น</h2>
                <ol className="list-decimal space-y-1 ps-5 text-muted-foreground">
                    <li>ตั้งชื่อร้าน โลโก้ และสีธีม ที่ หน้าเว็บ → ข้อมูลร้าน</li>
                    <li>ใส่บัญชีรับเงินที่ ตั้งค่า → ข้อมูลชำระเงิน</li>
                    <li>เพิ่มสินค้าและแพ็กเกจ แล้วนำเข้าสต๊อก</li>
                    <li>ตั้งแจ้งเตือน Telegram เพื่อรู้ทันทีเมื่อมีออเดอร์</li>
                    <li>ลองสั่งซื้อเองหนึ่งครั้งจากหน้าร้าน ก่อนเปิดขายจริง</li>
                </ol>
            </section>
            <HelpList entries={entries} />
        </div>
    );
}
