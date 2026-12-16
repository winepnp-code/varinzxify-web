"use client";

import { MousePointerClick } from "lucide-react";
import { useRouter } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { pathOf, type TourStep, writeTour } from "./tour-store";

/**
 * ปุ่ม "พาไปดู" ข้างขั้นตอนในคู่มือ: จำทัวร์ แล้วเปิดหน้าของขั้นนั้น → GuideTour ไฮไลต์ปุ่มจริง
 * ใช้ที่: guide-blocks.tsx
 */
export default function TourButton({
    title,
    steps,
    index,
    onStart,
    className,
}: {
    title: string;
    steps: TourStep[];
    index: number;
    /** เช่น ปิด Sheet "วิธีใช้หน้านี้" ก่อนเริ่ม */
    onStart?: () => void;
    className?: string;
}) {
    const router = useRouter();
    const step = steps[index]!;
    return (
        <button
            type="button"
            className={cn(buttonVariants({ size: "sm", variant: "soft" }), "h-8 px-3 text-xs", className)}
            onClick={() => {
                onStart?.();
                writeTour({ title, steps, index });
                if (step.href && pathOf(step.href) !== pathOf(window.location.pathname)) router.push(step.href);
            }}
        >
            <MousePointerClick aria-hidden="true" />
            พาไปดู
        </button>
    );
}
