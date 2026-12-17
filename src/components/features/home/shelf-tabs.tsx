"use client";

import { Star } from "lucide-react";
import { Tabs } from "radix-ui";
import type { ReactNode } from "react";

import { useCountdown } from "@/components/features/products/deal-timer";
import { DealIcon } from "@/components/ui/deal-icon";

import styles from "./store-showcase.module.css";

// นาฬิกาหัวข้อ "ดีลพิเศษวันนี้" (store-showcase.tsx) · ตัวนับใช้ร่วมกับแถบบนการ์ด ← products/deal-timer.tsx
export function DealClock({ endsAt }: { endsAt: string }) {
    const { left, parts: [hours, minutes, seconds] } = useCountdown(endsAt);
    if (!(left > 0)) return null;
    return (
        <span className={styles.clock} role="timer">
            {/* ไอคอนนาฬิกาจับเวลาชุดเดียวกับหัวข้อดีล/การ์ด ← ui/deal-icon.tsx */}
            <DealIcon className={styles.clockIcon} />
            <span>สิ้นสุดใน</span><b>{hours}</b> : <b>{minutes}</b> : <b>{seconds}</b>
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
                <h2><Star aria-hidden="true" />{title}</h2>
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
