import type { ActivityItem } from "@/lib/data";

export const ACTIVITY_STYLE: Record<ActivityItem["kind"], { emoji: string; tone: string }> = {
    purchase: { emoji: "🛒", tone: "bg-pastel-mint" },
    product_new: { emoji: "✨", tone: "bg-pastel-lavender" },
    product_update: { emoji: "🏷️", tone: "bg-pastel-peach" },
    restock: { emoji: "📦", tone: "bg-pastel-sky" },
};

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
