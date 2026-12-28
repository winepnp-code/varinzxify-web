"use client";

import { Tabs } from "radix-ui";
import type { ReactNode } from "react";

import { useCountdown } from "@/components/features/products/deal-timer";
import { GoldStar } from "@/components/ui/hot-badge";

import styles from "./store-showcase.module.css";

// นาฬิกาหัวข้อ "ดีลพิเศษวันนี้" (store-showcase.tsx) · ตัวนับใช้ร่วมกับแถบบนการ์ด ← products/deal-timer.tsx
export function DealClock({ endsAt }: { endsAt: string }) {
    const { left, days, parts: [hours, minutes, seconds] } = useCountdown(endsAt);
    if (!(left > 0)) return null;
    return (
        <span className={styles.clock} role="timer">
            <span>สิ้นสุดใน</span>{days > 0 && <><b>{days}</b> วัน </>}<b>{hours}</b> : <b>{minutes}</b> : <b>{seconds}</b>
        </span>
    );
}

export default function ShelfTabs({ groups, title = "สินค้าแนะนำ" }: {
    groups: { key: string; title: string; content: ReactNode }[];
    /** หัวข้อแถบ (market ใช้หัวข้ออื่นได้) */
    title?: string;
}) {
    if (!groups.length) return null;
    return (
        <Tabs.Root defaultValue="all">
            <div className={styles.heading}>
                {/* ไอคอนดาวทองแบบเหลี่ยม ← ui/hot-badge.tsx */}
                <h2><GoldStar className={styles.goldStar} />{title}</h2>
                <Tabs.List aria-label="หมวดสินค้าแนะนำ" className={styles.filters}>
                    {groups.map(({ key, title }) => (
                        <Tabs.Trigger key={key} value={key}>{title}</Tabs.Trigger>
                    ))}
                </Tabs.List>
            </div>
            {groups.map(({ key, content }) => (
                <Tabs.Content key={key} value={key}>{content}</Tabs.Content>
            ))}
        </Tabs.Root>
    );
}
