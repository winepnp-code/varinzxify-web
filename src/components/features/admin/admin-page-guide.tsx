"use client";

import { BookOpen, Lightbulb, MapPin, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { PreviewPlacement } from "./admin-preview";
import { pageGuide, RESOURCE_GUIDE } from "./page-guides";
import { adminDestination } from "./preview-destinations";

const STORAGE_KEY = "vz-admin-guide-open";

/**
 * กล่อง "วิธีใช้หน้านี้" บนทุกหน้าหลังบ้าน (เรียกจาก app/admin/layout.tsx)
 *   ขั้นตอน + หมายเหตุ ← page-guides.ts · ข้อมูลไปแสดงที่ไหน ← preview-destinations.ts
 *   หน้าตั้งค่า (/admin/settings/*) และ /admin/r/* มีพรีวิวปลายทางของตัวเองแล้ว → กล่องนี้ไม่แสดงซ้ำ
 *   จำว่าเปิด/ปิดกล่องไว้ใน localStorage (ทุกหน้าใช้ค่าเดียวกัน)
 */
export default function AdminPageGuide() {
    const path = usePathname();
    const [open, setOpen] = useState(true);
    useEffect(() => setOpen(localStorage.getItem(STORAGE_KEY) !== "0"), []);

    if (!path || path === "/admin/products/new") return null;
    const ownPreview = path.startsWith("/admin/settings/") || path.startsWith("/admin/r/");
    const guide = pageGuide(path) ?? (path.startsWith("/admin/r/") ? RESOURCE_GUIDE : undefined);
    const destination = ownPreview ? undefined : adminDestination(path);
    if (!guide && !destination) return null;

    return (
        <details
            open={open}
            onToggle={(event) => {
                const next = event.currentTarget.open;
                setOpen(next);
                localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
            }}
            className="mb-4 rounded-2xl border border-border bg-card p-4 text-sm shadow-sm"
        >
            <summary className="flex cursor-pointer items-center gap-2 font-medium">
                <BookOpen className="size-4 text-primary" aria-hidden="true" /> วิธีใช้หน้านี้
                <Link href="/admin/help" className="ms-auto text-xs font-normal text-primary hover:underline">
                    ดูคู่มือทั้งหมด
                </Link>
            </summary>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
                {guide && (
                    <div>
                        <p className="mb-1 flex items-center gap-1.5 font-medium">
                            <Lightbulb className="size-4 text-primary" aria-hidden="true" /> ทำทีละขั้น
                        </p>
                        <ol className="list-decimal space-y-1 ps-5 text-muted-foreground">
                            {guide.steps.map((step) => (
                                <li key={step}>{step}</li>
                            ))}
                        </ol>
                    </div>
                )}
                {guide?.notes && (
                    <div className="rounded-xl bg-warning/10 p-3">
                        <p className="mb-1 flex items-center gap-1.5 font-medium text-warning">
                            <TriangleAlert className="size-4" aria-hidden="true" /> หมายเหตุ
                        </p>
                        <ul className="list-disc space-y-1 ps-5 text-muted-foreground">
                            {guide.notes.map((note) => (
                                <li key={note}>{note}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
            {destination && (
                <div className="mt-4">
                    <p className="mb-2 flex items-center gap-1.5 font-medium">
                        <MapPin className="size-4 text-primary" aria-hidden="true" /> ข้อมูลในหน้านี้มีผลที่ไหน
                    </p>
                    <PreviewPlacement destinations={[destination]} />
                </div>
            )}
        </details>
    );
}
