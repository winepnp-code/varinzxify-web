import Link from "next/link";

import type { Permission } from "@/lib/validators/access";

import ScrollTabs from "./scroll-tabs";

const TABS = [
    // หน้าสินค้าแอป (app/admin/products/apps) อยู่แถบเดียวกับสต๊อก → จัดการแอปพรีเมียมครบในที่เดียว
    { key: "products", label: "สินค้าและราคา", permission: "products.manage", href: "/admin/products/apps" },
    { key: "work", label: "งานค้าง", permission: "inventory.manage" },
    { key: "stock", label: "เพิ่มสต๊อก", permission: "inventory.manage" },
    { key: "units", label: "รายการสต๊อก", permission: "inventory.manage" },
    { key: "templates", label: "แม่แบบฟอร์ม", permission: "inventory.manage" },
    { key: "rules", label: "กฎการใช้งาน", permission: "products.manage" },
    { key: "report", label: "รายงาน", permission: "inventory.manage" },
    { key: "providers", label: "ผู้ให้บริการ", permission: "inventory.manage" },
    // ค่าตั้งของแอปพรีเมียม (app/admin/settings/[key]) อยู่แถบเดียวกัน
    { key: "premium", label: "จ่ายตรง QR/บัตร", permission: "settings.manage", href: "/admin/settings/premium" },
    { key: "premium_ops", label: "แจ้งหมดอายุ", permission: "settings.manage", href: "/admin/settings/premium_ops" },
] as const satisfies { key: string; label: string; permission: Permission; href?: string }[];

/** แท็บของหน้าสต๊อก (/admin/premium?tab=) ที่คนนี้เปิดได้ · ทั้งหน้าต้องมีสิทธิ์ inventory.manage */
export const premiumTabs = (permissions: ReadonlySet<Permission>) =>
    permissions.has("inventory.manage") ? TABS.filter((t) => !("href" in t) && permissions.has(t.permission)) : [];

/**
 * แถบเดียวของแอปพรีเมียม: สินค้า + สต๊อก + งานค้าง + ค่าตั้ง ใช้ทั้ง /admin/products/apps, /admin/premium และ /admin/settings/premium*
 * variant = แพ็กเกจที่เลือกอยู่ (สลับแท็บสต๊อกแล้วไม่ต้องเลือกใหม่)
 */
export default function PremiumTabs({
    active,
    permissions,
    variant,
}: {
    active: string;
    permissions: ReadonlySet<Permission>;
    variant?: string;
}) {
    const stock = premiumTabs(permissions);
    const tabs = TABS.filter((t) => ("href" in t ? permissions.has(t.permission) : stock.includes(t)));
    if (tabs.length < 2) return null;
    const stockHref = (key: string) =>
        `/admin/premium?${new URLSearchParams({ tab: key, ...(variant ? { variant } : {}) })}`;
    return (
        <ScrollTabs label="แอปพรีเมียม" active={active}>
            {tabs.map((t) => (
                <Link
                    key={t.key}
                    href={"href" in t ? t.href : stockHref(t.key)}
                    aria-current={active === t.key ? "page" : undefined}
                    className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-input bg-card px-4 text-sm md:min-h-9 hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:font-medium aria-[current=page]:text-primary-foreground"
                >
                    {t.label}
                </Link>
            ))}
        </ScrollTabs>
    );
}
