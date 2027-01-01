"use client";

import { Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { fetchActivity } from "@/app/actions/shop";
import type { ActivityItem } from "@/lib/data";
import { timeAgo } from "@/lib/time-ago";

import { ACTIVITY_STYLE, ActivityIcon, ActivityText } from "./activity-text";

/** แถบวิ่งใต้ header: คนซื้อ สินค้าใหม่ เติมสต๊อก — ดึงใหม่ทุก 20 วินาที (หยุดเมื่อแท็บซ่อน) */
/** pastel = หน้าแรกแบบร้านแน่น (market): ป้าย LIVE และพื้นแถบเป็นพาสเทล ← app/(main)/layout.tsx */
export default function LiveTicker({ initial, pastel = false }: { initial: ActivityItem[]; pastel?: boolean }) {
    const [items, setItems] = useState(initial);
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const tick = () => {
            if (document.hidden) return;
            fetchActivity(20).then(
                (next) => {
                    setItems(next);
                    setNow(Date.now());
                },
                () => undefined,
            );
        };
        const id = window.setInterval(tick, 20_000);
        return () => window.clearInterval(id);
    }, []);
    if (items.length === 0) return null;
    const list = items.slice(0, 12);
    const row = (hidden: boolean) =>
        list.map((it) => (
            <li
                key={`${hidden ? "b" : "a"}-${it.id}`}
                aria-hidden={hidden || undefined}
                className="flex shrink-0 items-center gap-2 px-5"
            >
                <span className={`grid size-6 place-items-center rounded-full text-xs ${ACTIVITY_STYLE[it.kind].tone}`}>
                    <ActivityIcon kind={it.kind} />
                </span>
                {it.product ? (
                    <Link
                        href={`/products/${it.product.slug}`}
                        prefetch={false}
                        tabIndex={hidden ? -1 : undefined}
                        className="hover:underline"
                    >
                        <ActivityText item={it} />
                    </Link>
                ) : (
                    <span>
                        <ActivityText item={it} />
                    </span>
                )}
                {/* เวลาบนเซิร์ฟเวอร์กับเครื่องลูกค้าคาบเกี่ยวนาทีได้ · ไม่ใส่ suppress React จะวาดหน้าใหม่ทั้งหน้า (error 418) */}
                <span suppressHydrationWarning className="text-xs text-muted-foreground">
                    · {timeAgo(it.created_at, now)}
                </span>
            </li>
        ));
    return (
        <div
            className={`vzx-marquee-wrap flex items-center border-b text-sm backdrop-blur ${
                pastel ? "border-primary/10 bg-pastel-lavender/40" : "border-border bg-card/80"
            }`}
        >
            <span
                className={`z-10 flex shrink-0 items-center gap-1.5 px-3 py-2 text-xs font-semibold ${
                    pastel ? "bg-pastel-pink text-foreground" : "bg-primary text-primary-foreground"
                }`}
            >
                <Radio className={`size-3.5 animate-pulse ${pastel ? "text-primary" : ""}`} aria-hidden="true" />
                LIVE
            </span>
            <div className="relative min-w-0 flex-1 overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]">
                <ul
                    aria-label="ความเคลื่อนไหวล่าสุดของร้าน"
                    className="vzx-marquee flex w-max"
                    style={{ ["--marquee-duration" as string]: `${Math.max(25, list.length * 6)}s` }}
                >
                    {row(false)}
                    {row(true)}
                </ul>
            </div>
        </div>
    );
}
