import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { ADMIN_MENU } from "@/components/features/admin/admin-menu";
import { AppIcon } from "@/components/ui/app-icon";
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
    return (
        <div className="flex min-h-dvh flex-wrap bg-muted/40">
            <aside className="w-full flex-[1_1_240px] border-b border-border bg-card p-4 lg:sticky lg:top-0 lg:h-dvh lg:max-w-64 lg:overflow-y-auto lg:border-b-0 lg:border-r">
                <Link href="/admin" className="mb-4 block px-3 font-display text-xl font-semibold">
                    varinzxify Admin
                </Link>
                <nav aria-label="เมนูหลังบ้าน" className="flex flex-col gap-4 text-sm">
                    {ADMIN_MENU.map((g) => {
                        const items = g.items.filter((i) => actor.permissions.has(i.permission));
                        if (!items.length) return null;
                        return (
                            <div key={g.group}>
                                <p className="px-3 pb-1 text-xs text-muted-foreground">{g.group}</p>
                                <ul>
                                    {items.map((i) => (
                                        <li key={i.href}>
                                            <Link
                                                href={i.href}
                                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-muted"
                                            >
                                                <AppIcon
                                                    name={i.icon}
                                                    className="size-4 shrink-0 text-muted-foreground"
                                                />
                                                <span className="flex-1">{i.label}</span>
                                                {badge(i.count) > 0 && (
                                                    <span
                                                        className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-xs font-semibold leading-5 text-white tabular-nums"
                                                        aria-label={`งานค้าง ${badge(i.count)} รายการ`}
                                                    >
                                                        {badge(i.count) > 99 ? "99+" : badge(i.count)}
                                                    </span>
                                                )}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </nav>
            </aside>
            <main id="main" className="min-w-0 flex-[999_1_640px] p-4 sm:p-8">
                {settings.maintenance?.enabled && (
                    <Link
                        href="/admin/settings/maintenance"
                        className="mb-4 block rounded-xl bg-destructive px-4 py-2 text-sm font-medium text-white"
                    >
                        ⚠ ร้านปิดปรับปรุงอยู่ — ลูกค้าเข้าหน้าร้านไม่ได้ · กดเพื่อเปิดร้าน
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
                {children}
            </main>
        </div>
    );
}
