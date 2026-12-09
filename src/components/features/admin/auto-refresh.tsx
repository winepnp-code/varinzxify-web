"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Loader } from "@/components/ui/loaders/loader";

/** โหลดข้อมูลใหม่ทุก N วินาที (เฉพาะตอนเปิดแท็บอยู่) + ปุ่มรีเฟรชเอง */
export default function AutoRefresh({
    seconds = 60,
    label = "รีเฟรชรายการงานค้าง",
}: {
    seconds?: number;
    label?: string;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [at, setAt] = useState<string | null>(null);
    useEffect(() => {
        const stamp = () => setAt(new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }));
        stamp();
        const id = window.setInterval(() => {
            if (document.hidden) return;
            start(() => router.refresh());
            stamp();
        }, seconds * 1000);
        const onVisible = () => {
            if (!document.hidden) {
                start(() => router.refresh());
                stamp();
            }
        };
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            window.clearInterval(id);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [router, seconds]);
    return (
        <button
            type="button"
            onClick={() => {
                start(() => router.refresh());
                setAt(new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }));
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            aria-label={label}
        >
            {pending ? (
                <Loader size="sm" inline tone="current" label="กำลังรีเฟรช" />
            ) : (
                <RefreshCw className="size-3.5" aria-hidden="true" />
            )}
            {at ? `อัปเดต ${at} · อัตโนมัติทุก ${seconds} วิ` : "รีเฟรช"}
        </button>
    );
}
