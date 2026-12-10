"use client";

import { Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { fetchActivity } from "@/app/actions/shop";
import type { ActivityItem } from "@/lib/data";
import { timeAgo } from "@/lib/time-ago";

import { ACTIVITY_STYLE, ActivityIcon, ActivityText } from "./activity-text";

/** แถบวิ่งใต้ header: คนซื้อ สินค้าใหม่ เติมสต๊อก — ดึงใหม่ทุก 20 วินาที (หยุดเมื่อแท็บซ่อน) */
export default function LiveTicker({ initial }: { initial: ActivityItem[] }) {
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
                <span className="text-xs text-muted-foreground">· {timeAgo(it.created_at, now)}</span>
            </li>
        ));
    return (
        <div className="vzx-marquee-wrap flex items-center border-b border-border bg-card/80 text-sm backdrop-blur">
            <span className="z-10 flex shrink-0 items-center gap-1.5 bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
                <Radio className="size-3.5 animate-pulse" aria-hidden="true" />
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
