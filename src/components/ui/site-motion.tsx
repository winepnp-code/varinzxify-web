"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

import type { UiSettings } from "@/lib/ui-settings";

/**
 * ตัวครอบแอนิเมชันของ motion: เคารพ "ลดการเคลื่อนไหว" ของผู้ใช้ และค่า motion จากหลังบ้าน (off = ปิด, calm = นุ่มช้าลง)
 * ครอบเฉพาะจุดที่ใช้ motion (toast-cards.tsx, admin/sections-manager.tsx) ไม่ครอบทั้งเว็บ → หน้าร้านไม่ต้องโหลด motion ตอนเปิด
 */
export function SiteMotion({ motion, children }: { motion: UiSettings["motion"]; children: ReactNode }) {
    return (
        <MotionConfig
            reducedMotion={motion === "off" ? "always" : "user"}
            transition={
                motion === "calm"
                    ? { type: "spring", stiffness: 140, damping: 26 }
                    : { type: "spring", stiffness: 260, damping: 30 }
            }
        >
            {children}
        </MotionConfig>
    );
}
