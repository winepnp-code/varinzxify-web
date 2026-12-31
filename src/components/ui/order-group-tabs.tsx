import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { groupsIn, ORDER_GROUPS, type OrderGroup, type OrderTab } from "@/lib/order-groups";
import { cn } from "@/lib/utils";

/**
 * แท็บหมวดคำสั่งซื้อ (ทั้งหมด / แอปพรีเมียม / สติกเกอร์ LINE / ...) เป็นลิงก์ ไม่ต้องใช้ JS
 * ใช้ที่ /account (order-history-card.tsx), /account/orders ([section]/page.tsx) และ /admin/orders
 */
export function OrderGroupTabs({
    tabs,
    active,
    href,
    className,
}: {
    tabs: { key: OrderTab; label: string }[];
    active: OrderTab;
    href: (tab: OrderTab) => string;
    className?: string;
}) {
    return (
        <nav
            aria-label="กรองประเภทสินค้า"
            className={cn("flex flex-wrap gap-1.5", className)}
        >
            {tabs.map((t) => (
                <Link
                    key={t.key || "all"}
                    href={href(t.key)}
                    scroll={false}
                    aria-current={t.key === active ? "page" : undefined}
                    className={cn(
                        "whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition-colors",
                        t.key === active
                            ? "bg-primary font-medium text-primary-foreground"
                            : "bg-muted/60 text-muted-foreground hover:bg-muted",
                    )}
                >
                    {t.label}
                </Link>
            ))}
        </nav>
    );
}

/** ป้ายหมวดของคำสั่งซื้อ · admin = ใช้ชื่อหลังบ้าน (มีชื่อผู้ให้บริการ) */
export function OrderGroupBadges({ items, admin = false }: { items: { group: OrderGroup }[]; admin?: boolean }) {
    return groupsIn(items).map((g) => (
        <Badge key={g} tone={ORDER_GROUPS[g].tone} className="px-2 py-0.5 font-normal">
            {(admin && ORDER_GROUPS[g].admin) || ORDER_GROUPS[g].label}
        </Badge>
    ));
}
