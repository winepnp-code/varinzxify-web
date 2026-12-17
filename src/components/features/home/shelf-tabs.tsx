"use client";

import { Star } from "lucide-react";
import { Tabs } from "radix-ui";
import { type ReactNode, useEffect, useState } from "react";

import styles from "./store-showcase.module.css";

export function DealClock({ endsAt }: { endsAt: string }) {
    const [left, setLeft] = useState(0);
    useEffect(() => {
        const end = Date.parse(endsAt);
        const tick = () => {
            const seconds = Math.ceil((end - Date.now()) / 1000);
            setLeft(seconds);
            if (!(seconds > 0)) clearInterval(timer);
        };
        const timer = setInterval(tick, 1000);
        tick();
        return () => clearInterval(timer);
    }, [endsAt]);
    if (!(left > 0)) return null;
    const [hours, minutes, seconds] = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
        .map(value => String(value).padStart(2, "0"));
    return (
        <span className={styles.clock} role="timer">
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
