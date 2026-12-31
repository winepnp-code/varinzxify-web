import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

import styles from "./shop-icons.module.css";

/**
 * ไอคอนหมวดชุดของร้าน: สิ่งของ 3 มิติ ปั้นและเรนเดอร์ใหม่ทั้งหมด (ไม่ได้มาจากคลังไอคอนหรือรูปของร้านอื่น)
 *   ใช้ที่ปุ่มใต้แบนเนอร์ร้านแน่น (CategoryChips ใน home/store-showcase.tsx) · ชื่ออยู่ใน lib/nav-links.ts
 *   และการ์ดสถิติร้าน (ShopStatsSection ใน home/activity-sections.tsx)
 * สีเปลี่ยนตามธีม: public/shop-icons/<ชื่อ>.webp 1 ไฟล์มี 4 ช่องเรียงแนวนอน
 *   1 ภาพแสงเงา (เทากลาง + สีคงที่ เช่น เหรียญทอง) · 2 หน้ากากพื้นที่สีนำ · 3 หน้ากากพื้นที่สีรอง · 4 แสงสะท้อนสีขาว
 *   CSS ย้อมช่อง 2 และ 3 ด้วยสีธีมแบบ multiply ทับช่อง 1 แล้วปิดด้วยช่อง 4 (shop-icons.module.css)
 * tone a = สีหลัก · b = สีรอง · c = สีกลางระหว่างสองสี
 */
export type ShopTone = "a" | "b" | "c";

export const SHOP_ICON_NAMES = [
    "video", "apps", "music", "ai", "design", "work", "edu", "all", "games", "fonts", "mobile", "cards", "bills",
    "topup", "bag", "gift", "discord-gifts", "line-stickers", "chat", "crown", "star",
    "home", "flame", "newest", "promo", "coupon",
    "members", "ready", "stock", "sold",
] as const;
export type ShopIconName = (typeof SHOP_ICON_NAMES)[number];

export function ShopIcon({ name, tone = "a", className }: { name: ShopIconName; tone?: ShopTone; className?: string }) {
    const sheet = { "--sheet": `url("/shop-icons/${name}.webp")` } as CSSProperties;
    // ใช้ <i> ไม่ใช้ <span> เพราะปุ่มหมวดจัดหน้า span เป็นข้อความ (designed-home.module.css)
    return (
        <i aria-hidden="true" data-shop-icon={name} data-tone={tone} className={cn(styles.icon, className)}>
            <i className={styles.art} style={sheet}>
                <i className={styles.main} />
                <i className={styles.alt} />
                <i className={styles.shine} />
            </i>
        </i>
    );
}
