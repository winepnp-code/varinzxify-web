import { AppIcon } from "@/components/ui/app-icon";
import type { ActivityItem } from "@/lib/data";

/** ไอคอน + สีพื้นของกิจกรรมแต่ละแบบ (ชื่อไอคอนจาก ui/app-icon.tsx) → ใช้ที่ live-ticker.tsx, activity-sections.tsx */
export const ACTIVITY_STYLE: Record<ActivityItem["kind"], { icon: string; tone: string }> = {
    purchase: { icon: "shopping-cart", tone: "bg-pastel-mint text-success" },
    product_new: { icon: "sparkles", tone: "bg-pastel-lavender text-accent-foreground" },
    product_update: { icon: "tag", tone: "bg-pastel-peach text-warning" },
    restock: { icon: "package", tone: "bg-pastel-sky text-primary" },
};

/** ไอคอนของกิจกรรม (แทนอิโมจิเดิม) */
export function ActivityIcon({ kind, className }: { kind: ActivityItem["kind"]; className?: string }) {
    return <AppIcon name={ACTIVITY_STYLE[kind].icon} className={className ?? "size-3.5"} />;
}

/** ข้อความหนึ่งรายการ เช่น "wi***y ซื้อ Netflix Premium (จอนอก 7 วัน)" */
export function ActivityText({ item }: { item: ActivityItem }) {
    const verb =
        item.kind === "purchase"
            ? "ซื้อ"
            : item.kind === "product_new"
              ? "สินค้าใหม่"
              : item.kind === "restock"
                ? "เติมสต๊อก"
                : "อัปเดตราคา";
    return (
        <>
            {item.actor_masked && <b className="font-semibold text-primary">{item.actor_masked} </b>}
            {verb} <b className="font-medium">{item.title}</b>
            {item.detail && item.kind !== "restock" && item.kind !== "product_new" && (
                <span className="text-muted-foreground"> ({item.detail})</span>
            )}
        </>
    );
}
