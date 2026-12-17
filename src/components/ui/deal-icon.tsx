import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * ไอคอนหัวข้อ "ดีลพิเศษวันนี้" — นาฬิกาจับเวลา + สายฟ้า (SVG วาดเอง)
 *   ตัวเรือนไล่สีจากสีหลักของธีม (primary อ่อน → เข้ม) · สายฟ้าสี warning ขอบขาว เปลี่ยนตามธีมที่แอดมินตั้ง · เข็มวินาทีหมุนช้าๆ (ปิดเองถ้าผู้ใช้ตั้งลดการเคลื่อนไหว)
 *   ใช้ที่ components/features/home/store-showcase.tsx (หัวข้อดีล คู่กับนาฬิกานับถอยหลัง DealClock)
 */
export function DealIcon({ className }: { className?: string }) {
    const id = useId().replace(/:/g, ""); // gradient ไม่ชนกันถ้ามีหลายอันในหน้า
    return (
        <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("shrink-0 overflow-visible", className)}>
            <defs>
                <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" style={{ stopColor: "color-mix(in srgb, var(--primary) 82%, white)" }} />
                    <stop offset="1" style={{ stopColor: "color-mix(in srgb, var(--primary) 78%, black)" }} />
                </linearGradient>
            </defs>
            {/* ปุ่มกดด้านบน + ปุ่มข้าง */}
            <rect x="19" y="2" width="10" height="6" rx="2" style={{ fill: "color-mix(in srgb, var(--primary) 78%, black)" }} />
            <rect x="35.5" y="8.5" width="7" height="5" rx="2" transform="rotate(45 39 11)" style={{ fill: "color-mix(in srgb, var(--primary) 78%, black)" }} />
            {/* ตัวเรือนนาฬิกา */}
            <circle cx="24" cy="27" r="18" fill={`url(#${id}-body)`} />
            {/* ขีดบอกเวลา 4 ทิศ */}
            <g stroke="var(--primary-foreground)" strokeWidth="2.2" strokeLinecap="round" opacity="0.85">
                <path d="M24 12v2.5M24 39.5V42M9 27h2.5M36.5 27H39" />
            </g>
            {/* สายฟ้ากลางหน้าปัด */}
            <path d="M26.5 15.5 17 29h6.2l-2.2 10.5L31 25.5h-6.3l1.8-10Z" fill="var(--warning)" stroke="white" strokeWidth="1.3" strokeLinejoin="round" />
            {/* เข็มวินาทีหมุน (deal-icon-hand ใน component-motion.css) */}
            <g className="deal-icon-hand" style={{ transformOrigin: "24px 27px" }}>
                <path d="M24 27V13.5" stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
            </g>
            <circle cx="24" cy="27" r="2.2" fill="white" />
        </svg>
    );
}
