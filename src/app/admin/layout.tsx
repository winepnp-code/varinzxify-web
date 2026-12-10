import type { Metadata } from "next";
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ADMIN_MENU } from "@/components/features/admin/admin-menu";
import { AdminNavigation, AdminNavLinks } from "@/components/features/admin/admin-navigation";
import AdminPageGuide from "@/components/features/admin/admin-page-guide";
import { MobileNav } from "@/components/layout/mobile-nav";
import BackButton from "@/components/ui/back-button";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = {
    title: { default: "หลังบ้าน", template: "%s · หลังบ้าน varinzxify" },
    robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
    const [actor, settings] = await Promise.all([requireStaff(), getSettings()]);
    const counts = await adminApi.worklistCounts().catch(() => null);
    const badge = (keys?: (keyof NonNullable<typeof counts>)[]) =>
        counts && keys ? keys.reduce((n, k) => n + (counts[k] ?? 0), 0) : 0;

    const secretary = { href: "/admin/secretary", icon: "message-circle", label: "เลขาส่วนตัว", badge: 0 };
    const groups = ADMIN_MENU.flatMap(({ group, items }) => {
        const visible = items
            .filter(({ permission }) => actor.permissions.has(permission))
            .map(({ href, icon, label, count }) => ({ href, icon, label, badge: badge(count) }));
        return visible.length ? [{ label: group, icon: items[0]?.icon ?? "layout-grid", items: visible }] : [];
    });

    return (
        <div className="flex min-h-dvh flex-col bg-muted/40 lg:flex-row">
            {/* แถบบนสุดบนมือถือ: ปุ่มเปิดเมนู (Drawer → components/layout/mobile-nav.tsx) */}
            <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/90 px-2 py-1 backdrop-blur lg:hidden">
                <MobileNav title="เมนูหลังบ้าน">
                    <nav aria-label="เมนูหลังบ้าน (มือถือ)" className="flex flex-col gap-4 text-sm">
                        <AdminNavLinks items={[secretary]} />
                        {groups.map(({ label, items }) => (
                            <div key={label}>
                                <p className="px-3 pb-1 text-xs text-muted-foreground">{label}</p>
                                <AdminNavLinks items={items} />
                            </div>
                        ))}
                    </nav>
                </MobileNav>
                <Link href="/admin" className="font-display text-lg font-semibold">
                    varinzxify Admin
                </Link>
            </div>
            {/* sidebar จอใหญ่ */}
            <aside className="hidden w-72 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:block lg:h-dvh">
                <AdminNavigation
                    groups={[...groups, { label: secretary.label, icon: secretary.icon, items: [secretary] }]}
                />
            </aside>
            <main id="main" className="min-w-0 flex-1 p-4 sm:p-8">
                {settings.maintenance?.enabled && (
                    <Link
                        href="/admin/settings/maintenance"
                        className="mb-4 flex items-center gap-2 rounded-xl bg-destructive px-4 py-2 text-sm font-medium text-white"
                    >
                        <TriangleAlert className="size-4 shrink-0" aria-hidden="true" /> ร้านปิดปรับปรุงอยู่ — ลูกค้าเข้าหน้าร้านไม่ได้ · กดเพื่อเปิดร้าน
                    </Link>
                )}
                {settings.maintenance?.orders_paused && !settings.maintenance.enabled && (
                    <Link
                        href="/admin/settings/maintenance"
                        className="mb-4 block rounded-xl bg-warning/15 px-4 py-2 text-sm font-medium text-warning"
                    >
                        ⏸ งดรับออเดอร์อยู่ · กดเพื่อเปิดรับออเดอร์
                    </Link>
                )}
                <BackButton root="/admin" wrap="mb-4" />
                <AdminPageGuide />
                {children}
            </main>
        </div>
    );
}
