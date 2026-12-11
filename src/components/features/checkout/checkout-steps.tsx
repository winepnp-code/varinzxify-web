import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

const STEPS = ["ตะกร้า", "เลือกวิธีจ่าย", "ชำระเงิน", "รับสินค้า"];

/**
 * แถบขั้นตอนการซื้อ ให้ลูกค้ารู้ว่าอยู่ตรงไหนและเหลืออีกกี่ขั้น
 * ใช้ที่: app/(main)/checkout/page.tsx (current=1) · app/(main)/payment/page.tsx (current=2)
 * current = ลำดับขั้นปัจจุบัน (เริ่ม 0) · ขั้นก่อนหน้าแสดงเครื่องหมายถูก
 */
export default function CheckoutSteps({ current }: { current: number }) {
    return (
        <ol aria-label="ขั้นตอนการสั่งซื้อ" className="mb-6 flex items-center gap-1 text-xs sm:gap-2 sm:text-sm">
            {STEPS.map((label, i) => {
                const done = i < current;
                const now = i === current;
                return (
                    <li
                        key={label}
                        aria-current={now ? "step" : undefined}
                        className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2"
                    >
                        <span
                            className={cn(
                                "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
                                done && "bg-primary text-primary-foreground",
                                now && "bg-primary/15 text-primary ring-2 ring-primary",
                                !done && !now && "bg-muted text-muted-foreground",
                            )}
                        >
                            {done ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                        </span>
                        {/* จอเล็ก: แสดงชื่อเฉพาะขั้นปัจจุบัน (ชื่อเต็มไม่ถูกตัด) · จอใหญ่: แสดงทุกขั้น */}
                        <span
                            className={cn(
                                "truncate",
                                now ? "font-medium text-foreground" : "sr-only text-muted-foreground sm:not-sr-only",
                            )}
                        >
                            {label}
                        </span>
                        {i < STEPS.length - 1 && <span aria-hidden="true" className="h-px flex-1 bg-border" />}
                    </li>
                );
            })}
        </ol>
    );
}
