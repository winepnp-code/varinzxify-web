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

// จุดของป้ายแฉก NEW!: วงรีกลาง 60,30 สลับจุดนอก/ใน 16 แฉก (คำนวณครั้งเดียวตอนโหลดไฟล์)
const BURST_POINTS = Array.from({ length: 32 }, (_, i) => {
    const angle = (i / 32) * Math.PI * 2;
    const [rx, ry] = i % 2 === 0 ? [57, 28] : [48, 22];
    return `${(60 + rx * Math.cos(angle)).toFixed(1)} ${(30 + ry * Math.sin(angle)).toFixed(1)}`;
}).join(" ");

/**
 * ป้าย "NEW!" (สินค้ามาใหม่) ชุดเดียวกับ HotBadge: ป้ายแฉกไล่ฟ้า→เขียว + ตัวอักษร NEW! เอียง สีขาวไล่เหลือง ขอบน้ำเงินเข้ม
 *   ใช้เป็นไอคอนหัวข้อ "สินค้ามาใหม่" หน้าแรก (home/store-showcase.tsx) · ไอคอนประดับ ซ่อนจาก screen reader
 *   ขนาดตาม className · สัดส่วน 2:1 เท่ากับ HotBadge
 */
export function NewBadge({ className }: { className?: string }) {
    // id ไม่ซ้ำต่อป้าย (gradient ไม่ชนกับป้ายอื่นในหน้า)
    const id = useId().replace(/:/g, "");
    return (
        <svg viewBox="0 0 120 60" aria-hidden="true" className={cn("drop-shadow-md", className)}>
            <defs>
                <linearGradient id={`${id}-burst`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#1fa2ff" />
                    <stop offset="1" stopColor="#12d8a5" />
                </linearGradient>
                <linearGradient id={`${id}-text`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="1" stopColor="#ffe066" />
                </linearGradient>
            </defs>
            {/* ป้ายแฉก (เส้นสีเดียวกันช่วยลบมุมแหลม) */}
            <path
                d={`M${BURST_POINTS}Z`}
                fill={`url(#${id}-burst)`}
                stroke={`url(#${id}-burst)`}
                strokeWidth="2"
                strokeLinejoin="round"
            />
            {/* NEW! เอียง: ขอบน้ำเงินด้านหลัง + ตัวไล่สีด้านหน้า */}
            <g transform="skewX(-12) translate(8 0)" fontFamily="system-ui, sans-serif" fontWeight={900} fontSize="25" textAnchor="middle">
                <text x="60" y="41" fill="#1b4fb8" stroke="#1b4fb8" strokeWidth="5" strokeLinejoin="round">NEW!</text>
                <text x="60" y="39" fill={`url(#${id}-text)`}>NEW!</text>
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
 * ไอคอนดาวทองแบบเหลี่ยม (สินค้าแนะนำ) ตามรูปที่เจ้าของส่งมา: ดาว 5 แฉกแบ่ง 10 หน้า สลับเหลืองอ่อน/ส้มทอง มุมมน ไม่มีขอบ
 * ใช้ที่หัวข้อ "สินค้าแนะนำ" หน้าแรก (home/shelf-tabs.tsx) · ไอคอนประดับ ซ่อนจาก screen reader
 */
const STAR_CENTER = "24 26";
// จุดยอดแฉก (O) และจุดเว้า (I) รอบศูนย์กลาง 24,26 เรียงตามเข็มนาฬิกาจากแฉกบน
const STAR_OUTER = ["24 5", "43.97 19.51", "36.34 42.99", "11.66 42.99", "4.03 19.51"];
const STAR_INNER = ["30.17 17.51", "33.99 29.24", "24 36.5", "14.01 29.24", "17.83 17.51"];
// แต่ละแฉกมี 2 หน้า: ซ้าย (ไปจุดเว้าก่อนหน้า) = เหลืองอ่อน · ขวา (ไปจุดเว้าถัดไป) = ส้มทอง
const STAR_FACETS = STAR_OUTER.flatMap((o, k) => [
    { d: `M${STAR_CENTER} L${o} L${STAR_INNER[(k + 4) % 5]}Z`, fill: "#f3d324" },
    { d: `M${STAR_CENTER} L${o} L${STAR_INNER[k]}Z`, fill: "#f8ac1b" },
]);

export function GoldStar({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("drop-shadow-sm", className)}>
            {/* ฐานดาวมุมมน (เส้นสีเดียวกันช่วยลบมุมแหลม) */}
            <path
                d={`M${STAR_OUTER.map((o, k) => `${o} ${STAR_INNER[k]}`).join(" ")}Z`}
                fill="#f8ac1b"
                stroke="#f8ac1b"
                strokeWidth="3"
                strokeLinejoin="round"
            />
            {STAR_FACETS.map((f, i) => <path key={i} d={f.d} fill={f.fill} />)}
        </svg>
    );
}
