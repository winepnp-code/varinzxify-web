"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/** เลื่อนขึ้นนุ่ม ๆ ตอนเข้าจอ — ใช้ transform/opacity เท่านั้น (ไม่ทำให้ layout กระโดด, CLS = 0) */
export function Reveal({
    children,
    delay = 0,
    className,
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
}) {
    return (
        <motion.div
            className={className}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay }}
        >
            {children}
        </motion.div>
    );
}
