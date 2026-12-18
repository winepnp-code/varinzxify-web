import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * ป้าย "HOT!" แบบลูกไฟ (สินค้าขายดี) — SVG วาดเอง ไม่ใช้ไฟล์รูป
 *   ลูกไฟหางเปลวไล่ส้ม→เหลืองพุ่งไปทางขวา + ตัวอักษร HOT! เอียง สีขาวไล่เหลือง ขอบแดง
 *   ใช้ที่การ์ดขายสินค้า (components/features/products/product-card.tsx) มุมขวาบนของรูป + ไอคอนหัวข้อดีลหน้าแรก (home/store-showcase.tsx)
 *   ขนาดตาม className (ความกว้าง) · สัดส่วน 2:1
 */
export function HotBadge({ className, decorative }: {
    className?: string;
    /** ใช้เป็นไอคอนประดับ (หัวข้อดีลหน้าแรก home/store-showcase.tsx) → ซ่อนจาก screen reader */
    decorative?: boolean;
}) {
    // id ไม่ซ้ำต่อป้าย (หลายการ์ดในหน้าเดียว gradient ไม่ชนกัน)
    const id = useId().replace(/:/g, "");
    const a11y = decorative ? { "aria-hidden": true } : { role: "img", "aria-label": "สินค้าขายดี" };
    return (
        <svg viewBox="0 0 120 60" {...a11y} className={cn("drop-shadow-md", className)}>
            <defs>
                <linearGradient id={`${id}-fire`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#ff5a1f" />
                    <stop offset="0.55" stopColor="#ff8a1f" />
                    <stop offset="1" stopColor="#ffc23a" />
                </linearGradient>
                <linearGradient id={`${id}-text`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="1" stopColor="#ffe066" />
                </linearGradient>
            </defs>
            {/* ลูกไฟ: หัวกลมด้านซ้าย หางเปลวแฉกไปทางขวา */}
            <path
                fill={`url(#${id}-fire)`}
                d="M26 56C12 56 3 46 3 33 3 19 14 9 28 9c10 0 16-4 24-7-3 5-4 8-3 10 9-5 20-8 34-8-7 4-11 8-12 12 12-3 25-3 36 1-11 1-19 4-24 8 9 0 18 2 24 6-10 0-19 2-26 5 6 2 11 5 14 9-12-3-24-3-33 0 3 3 4 7 4 11-8-4-17-6-26-5C46 52 37 56 26 56Z"
            />
            {/* HOT! เอียง: ขอบแดงด้านหลัง + ตัวไล่สีด้านหน้า */}
            <g transform="skewX(-12) translate(14 0)" fontFamily="system-ui, sans-serif" fontWeight={900} fontSize="27">
                <text x="16" y="42" fill="#d6281c" stroke="#d6281c" strokeWidth="5" strokeLinejoin="round">HOT!</text>
                <text x="16" y="40" fill={`url(#${id}-text)`}>HOT!</text>
            </g>
        </svg>
    );
}

/** ขายถึงกี่ชิ้นถึงขึ้นป้าย HOT */
export const HOT_MIN_SOLD = 10;

/**
 * กติกาป้าย HOT ใช้ทุกที่ (การ์ดขาย/การ์ดแบบเดิม ← product-card.tsx · Tile หน้าแรก ← store-showcase.tsx · หน้าสินค้า products/[slug])
 *   = ขายถึง HOT_MIN_SOLD และยังไม่หมด
 */
export function isHot(p: { sold_count: number; status: string; stock_total?: number | null }) {
    return p.sold_count >= HOT_MIN_SOLD && p.status !== "out_of_stock" && p.stock_total !== 0;
}

/**
 * ไอคอนดาวลูกไฟ (สินค้าแนะนำ) ชุดเดียวกับป้าย HOT: ไล่สีเหลือง→ส้ม ขอบแดง เอียงนิดๆ + ประกายขาว
 * ใช้ที่หัวข้อ "สินค้าแนะนำ" หน้าแรก (home/shelf-tabs.tsx) · ไอคอนประดับ ซ่อนจาก screen reader
 */
export function FireStar({ className }: { className?: string }) {
    const id = useId().replace(/:/g, "");
    return (
        <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("drop-shadow-sm", className)}>
            <defs>
                <linearGradient id={`${id}-star`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffe066" />
                    <stop offset="0.55" stopColor="#ffa52a" />
                    <stop offset="1" stopColor="#ff5a1f" />
                </linearGradient>
            </defs>
            <g transform="rotate(-12 24 25)">
                {/* ขอบแดงด้านหลัง + ดาวไล่สีด้านหน้า (มุมมน) */}
                <path
                    d="M24 6 29.3 17.7 42.1 19.1 32.6 27.8 35.2 40.4 24 34 12.8 40.4 15.4 27.8 5.9 19.1 18.7 17.7Z"
                    fill={`url(#${id}-star)`}
                    stroke="#d6281c"
                    strokeWidth="3.2"
                    strokeLinejoin="round"
                />
                {/* ประกายขาวมุมซ้ายบนของดาว */}
                <path d="M19.5 20.5c1.2-1.4 2.6-2.2 4.2-2.4" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
            </g>
            {/* ประกายเล็กรอบดาว */}
            <path d="M42 5.5 43 8l2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#ffb020" />
            <circle cx="6" cy="9" r="1.6" fill="#ff7a1f" />
        </svg>
    );
}
