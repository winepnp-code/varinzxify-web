import Link from "next/link";

import type { Permission } from "@/lib/validators/access";

const PRODUCTS = "products";
const TABS = [
    // หน้าสินค้าแอป (app/admin/products/apps) อยู่แถบเดียวกับสต๊อก → จัดการแอปพรีเมียมครบในที่เดียว
    { key: PRODUCTS, label: "สินค้าและราคา", permission: "products.manage" },
    { key: "work", label: "งานค้าง", permission: "inventory.manage" },
    { key: "stock", label: "เพิ่มสต๊อก", permission: "inventory.manage" },
    { key: "units", label: "รายการสต๊อก", permission: "inventory.manage" },
    { key: "templates", label: "แม่แบบฟอร์ม", permission: "inventory.manage" },
    { key: "rules", label: "กฎการใช้งาน", permission: "products.manage" },
    { key: "report", label: "รายงาน", permission: "inventory.manage" },
    { key: "providers", label: "ผู้ให้บริการ", permission: "inventory.manage" },
] as const satisfies { key: string; label: string; permission: Permission }[];

/** แท็บของหน้าสต๊อก (/admin/premium?tab=) ที่คนนี้เปิดได้ · ทั้งหน้าต้องมีสิทธิ์ inventory.manage */
export const premiumTabs = (permissions: ReadonlySet<Permission>) =>
    permissions.has("inventory.manage") ? TABS.filter((t) => t.key !== PRODUCTS && permissions.has(t.permission)) : [];

/**
 * แถบเดียวของแอปพรีเมียม: สินค้า + สต๊อก + งานค้าง ใช้ทั้ง /admin/products/apps และ /admin/premium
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
    const tabs = [...(permissions.has("products.manage") ? [TABS[0]] : []), ...premiumTabs(permissions)];
    if (tabs.length < 2) return null;
    const href = (key: string) =>
        key === PRODUCTS
            ? "/admin/products/apps"
            : `/admin/premium?${new URLSearchParams({ tab: key, ...(variant ? { variant } : {}) })}`;
    return (
        <nav aria-label="แอปพรีเมียม" className="mb-4 flex flex-wrap gap-2">
            {tabs.map((t) => (
                <Link
                    key={t.key}
                    href={href(t.key)}
                    aria-current={active === t.key ? "page" : undefined}
                    className="rounded-full border border-input bg-card px-4 py-1.5 text-sm hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:font-medium aria-[current=page]:text-primary-foreground"
                >
                    {t.label}
                </Link>
            ))}
        </nav>
    );
}
