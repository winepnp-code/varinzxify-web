"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useSitePath } from "@/lib/use-site-path";
import { cn } from "@/lib/utils";

const KEY = "vzx-nav";

/**
 * ปุ่มย้อนกลับแบบแคปซูล ใช้สีจากธีม (เข้ากับทุกธีม ทั้งสว่างและมืด)
 * มีประวัติในเว็บนี้ → ย้อนกลับ, เปิดจากลิงก์ตรง → ไปหน้าก่อนหน้าตามโครงสร้าง URL
 * ซ่อนเองที่หน้าแรก (root)
 */
export default function BackButton({
    root = "/",
    className,
    wrap,
}: {
    root?: string;
    className?: string;
    /** คลาสของกล่องครอบ (ไม่แสดงกล่องเลยที่หน้า root) */
    wrap?: string;
}) {
    const path = useSitePath();
    const router = useRouter();
    // นับหน้าที่เปิดในเว็บนี้ (ต่อแท็บ) เพื่อรู้ว่าย้อนกลับแล้วยังอยู่ในเว็บ
    useEffect(() => {
        sessionStorage.setItem(KEY, String(Number(sessionStorage.getItem(KEY) ?? 0) + 1));
    }, [path]);
    if (path === root) return null;
    const parent = path.slice(0, path.lastIndexOf("/")) || root;

    const button = (
        <button
            type="button"
            onClick={() => {
                if (Number(sessionStorage.getItem(KEY) ?? 0) > 1) router.back();
                else router.push(parent.startsWith(root) ? parent : root);
            }}
            className={cn(
                "group inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card/80 pe-4 ps-1.5 text-sm font-medium text-foreground shadow-sm backdrop-blur transition hover:border-primary/40 hover:bg-secondary hover:text-secondary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                className,
            )}
        >
            <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:-translate-x-0.5">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
            </span>
            ย้อนกลับ
        </button>
    );
    return wrap ? <div className={wrap}>{button}</div> : button;
}
