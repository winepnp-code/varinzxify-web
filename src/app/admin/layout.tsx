import type { Metadata, Viewport } from "next";
import { Pause, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { resolveMenu } from "@/components/features/admin/admin-menu";
import { AdminMobileLinks, AdminNavigation, BackToStore } from "@/components/features/admin/admin-navigation";
import AdminPageGuide from "@/components/features/admin/admin-page-guide";
import SectionTabs from "@/components/features/admin/section-tabs";
import { MobileNav } from "@/components/layout/mobile-nav";
import BackButton from "@/components/ui/back-button";
import { adminApi } from "@/lib/api/endpoints";
import { channelOn } from "@/lib/channels";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { publicImageUrl } from "@/lib/storage-url";
import { surfaceTheme } from "@/lib/theme";

export const metadata: Metadata = {
    title: { default: "หลังบ้าน", template: "%s · หลังบ้าน varinzxify" },
    robots: { index: false, follow: false },
};

/** สีแถบบนของเบราว์เซอร์มือถือ = พื้นหลังบ้าน (เลือกขาวแยกจากหน้าร้านได้) */
export async function generateViewport(): Promise<Viewport> {
    return { themeColor: surfaceTheme((await getSettings()).theme, "admin").background };
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
    const counts = adminApi.worklistCounts();
    counts.catch(() => undefined);
    const [actor, settings] = await Promise.all([requireStaff(), getSettings()]);
    // เมนูตามสิทธิ์ + ช่องทางที่เปิด (components/features/admin/admin-menu.ts) ขึ้นทันที
    //   ตัวเลขงานค้างต้องนับจากหลายตาราง → ส่งตามมาทีหลัง ไม่ให้ทั้งหน้าจอว่างรอ (use-late-groups.ts)
    type Counts = Awaited<ReturnType<typeof adminApi.worklistCounts>> | null;
    const menu = (found: Counts) =>
        resolveMenu(
            (p) => actor.permissions.has(p),
            (k) => channelOn(settings, k),
            (keys) => (found && keys ? keys.reduce((n, k) => n + (found[k] ?? 0), 0) : 0),
        );
    const groups = menu(null);
    const counted = counts.then(menu, () => groups);

    return (
        <div className="flex min-h-dvh flex-col bg-[var(--admin-page,color-mix(in_oklab,var(--muted)_40%,transparent))] lg:flex-row">
            {/* แถบบนสุดบนมือถือ: ปุ่มเปิดเมนู (Drawer → components/layout/mobile-nav.tsx) */}
            <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-card/90 px-2 py-1 backdrop-blur lg:hidden">
                <MobileNav title="เมนูหลังบ้าน" footer={<BackToStore />}>
                    <AdminMobileLinks groups={groups} counted={counted} />
                </MobileNav>
                <Link href="/admin" className="min-w-0 flex-1 truncate font-display text-lg font-semibold">
                    varinzxify Admin
                </Link>
                <AdminPageGuide side="bottom" />
            </div>
            {/* sidebar จอใหญ่ */}
            <aside className="hidden w-72 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:block lg:h-dvh">
                <AdminNavigation
                    groups={groups}
                    counted={counted}
                    brand={{ name: settings.store.name, logo: publicImageUrl(settings.store.logo_path) }}
                />
            </aside>
            <main id="main" className="vz-dash min-w-0 flex-1 p-4 sm:p-8">
                {settings.maintenance?.enabled && (
                    <Link
                        href="/admin/settings/maintenance"
                        className="mb-4 flex items-center gap-2 rounded-xl bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground"
                    >
                        <TriangleAlert className="size-4 shrink-0" aria-hidden="true" /> ร้านปิดปรับปรุงอยู่ —
                        ลูกค้าเข้าหน้าร้านไม่ได้ · กดเพื่อเปิดร้าน
                    </Link>
                )}
                {settings.maintenance?.orders_paused && !settings.maintenance.enabled && (
                    <Link
                        href="/admin/settings/maintenance"
                        className="mb-4 flex items-center gap-2 rounded-xl bg-warning/15 px-4 py-2 text-sm font-medium text-warning"
                    >
                        <Pause className="size-4 shrink-0" aria-hidden="true" /> งดรับออเดอร์อยู่ · กดเพื่อเปิดรับออเดอร์
                    </Link>
                )}
                <BackButton root="/admin" wrap="mb-4" />
                {/* แถบแท็บของหน้าที่ทำงานเดียวกัน (admin-menu.ts tabs) */}
                <SectionTabs groups={groups} counted={counted} />
                {children}
            </main>
        </div>
    );
}
