import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * เลื่อนขึ้นนุ่ม ๆ ตอนเข้าจอ · ใช้ CSS ล้วน (.vz-reveal ใน ui/component-motion.css)
 * เนื้อหาเห็นได้ทันทีแม้ JavaScript ยังโหลดไม่เสร็จ · เบราว์เซอร์ที่ไม่รองรับ = แสดงนิ่ง ๆ
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
    return <div className={cn("vz-reveal", className)}>{children}</div>;
}
