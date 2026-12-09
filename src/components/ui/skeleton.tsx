import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * โครงร่างระหว่างรอข้อมูล (Skeleton) มีแสงวาบสีธีมวิ่งผ่าน (คลาส .vz-skel ใน loaders/loaders.css)
 * ใช้ใน: loading.tsx ของแต่ละหน้า, ส่วนที่รอ Suspense/react-query
 */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
    return <div data-slot="skeleton" aria-hidden="true" className={cn("vz-skel rounded-md", className)} {...props} />;
}

/** ข้อความหลายบรรทัด (บรรทัดสุดท้ายสั้นกว่า ดูเป็นธรรมชาติ) */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
    return (
        <div className={cn("space-y-2", className)} aria-hidden="true">
            {Array.from({ length: lines }, (_, i) => (
                <Skeleton key={i} className={cn("h-3.5 rounded-full", i === lines - 1 ? "w-3/5" : "w-full")} />
            ))}
        </div>
    );
}

/** การ์ดสินค้า/เนื้อหา: รูป + ชื่อ + ราคา */
export function SkeletonCard({ className }: { className?: string }) {
    return (
        <div className={cn("rounded-xl border bg-card p-3", className)} aria-hidden="true">
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="mt-3 h-4 w-4/5 rounded-full" />
            <Skeleton className="mt-2 h-4 w-2/5 rounded-full" />
        </div>
    );
}

/** ตาราง (หน้าหลังบ้าน): หัวตาราง + แถวข้อมูล */
export function SkeletonTable({ rows = 6, cols = 4, className }: { rows?: number; cols?: number; className?: string }) {
    return (
        <div className={cn("overflow-hidden rounded-xl border bg-card", className)} aria-hidden="true">
            <div className="flex gap-4 border-b bg-muted/40 p-4">
                {Array.from({ length: cols }, (_, c) => (
                    <Skeleton key={c} className="h-3.5 flex-1 rounded-full" />
                ))}
            </div>
            {Array.from({ length: rows }, (_, r) => (
                <div key={r} className="flex gap-4 border-b p-4 last:border-b-0">
                    {Array.from({ length: cols }, (_, c) => (
                        <Skeleton key={c} className={cn("h-3.5 flex-1 rounded-full", c === 0 && "max-w-40")} />
                    ))}
                </div>
            ))}
        </div>
    );
}
