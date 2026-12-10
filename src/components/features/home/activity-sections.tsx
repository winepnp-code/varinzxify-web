import { Boxes, Package, ShoppingBag, Users } from "lucide-react";
import Link from "next/link";

import { getActivity, getStats } from "@/lib/data";
import { timeAgo } from "@/lib/time-ago";

import { ACTIVITY_STYLE, ActivityIcon, ActivityText } from "./activity-text";
import CountUp from "./count-up";
import SectionHeading from "./section-heading";

/** ตัวเลขสถิติร้าน นับขึ้นเมื่อเลื่อนมาเห็น */
export async function ShopStatsSection() {
    const s = await getStats();
    if (!s) return null;
    const items = [
        { label: "สมาชิก", value: s.members, icon: Users, tone: "bg-pastel-pink" },
        { label: "สินค้าพร้อมขาย", value: s.products, icon: Package, tone: "bg-pastel-lavender" },
        { label: "ในสต๊อก", value: s.in_stock, icon: Boxes, tone: "bg-pastel-mint" },
        { label: "ขายไปแล้ว", value: s.sold, icon: ShoppingBag, tone: "bg-pastel-peach" },
    ];
    return (
        <section className="container-page section-gap" aria-label="สถิติร้าน">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {items.map((it) => (
                    <li key={it.label} className={`flex items-center gap-3 rounded-2xl p-4 sm:p-5 ${it.tone}`}>
                        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-card/80 text-primary">
                            <it.icon className="size-5" aria-hidden="true" />
                        </span>
                        <span>
                            <span className="block font-display text-2xl font-semibold tabular-nums">
                                <CountUp value={it.value} />
                            </span>
                            <span className="text-xs text-muted-foreground">{it.label}</span>
                        </span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** ไทม์ไลน์ร้าน: รายการล่าสุด (ชื่อผู้ซื้อปิดบางส่วน) */
export async function ActivityTimelineSection() {
    const items = (await getActivity(20)).slice(0, 8);
    if (items.length === 0) return null;
    const now = Date.now();
    return (
        <section className="container-page section-gap">
            <SectionHeading title="ไทม์ไลน์ร้าน" subtitle="อัปเดตล่าสุด · คนซื้อ สินค้าใหม่ เติมสต๊อก" />
            <ol className="relative ml-3 border-l-2 border-dashed border-border">
                {items.map((it) => (
                    <li key={it.id} className="relative mb-4 pl-6 last:mb-0">
                        <span
                            className={`absolute -left-[15px] top-1 grid size-7 place-items-center rounded-full text-sm ring-4 ring-background ${ACTIVITY_STYLE[it.kind].tone}`}
                            aria-hidden="true"
                        >
                            <ActivityIcon kind={it.kind} className="size-4" />
                        </span>
                        <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
                            {it.product ? (
                                <Link href={`/products/${it.product.slug}`} className="hover:underline">
                                    <ActivityText item={it} />
                                </Link>
                            ) : (
                                <ActivityText item={it} />
                            )}
                            <time dateTime={it.created_at} className="mt-0.5 block text-xs text-muted-foreground">
                                {timeAgo(it.created_at, now)}
                            </time>
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
}
