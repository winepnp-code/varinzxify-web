import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { Destination } from "./preview-destinations";

export function PreviewPlacement({ destinations }: { destinations: Destination[] }) {
    return (
        <aside
            className={cn(
                "mb-5 grid gap-3 rounded-2xl border border-border bg-card shadow-sm p-4 text-sm",
                destinations.length > 1 && "sm:grid-cols-2",
            )}
            aria-label="ตำแหน่งที่แสดงหลังบันทึก"
        >
            {destinations.map((item) => (
                <div className="min-w-0" key={item.title}>
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-0.5 text-muted-foreground">{item.text}</p>
                    {item.href && (
                        <Link
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-block text-primary underline-offset-4 hover:underline"
                        >
                            เปิดหน้าที่ใช้งานอยู่ ↗
                        </Link>
                    )}
                </div>
            ))}
        </aside>
    );
}

export function AdminPreview({
    title = "พรีวิวก่อนบันทึก",
    caption,
    children,
}: {
    title?: string;
    caption?: string;
    children: ReactNode;
}) {
    return (
        <section className="min-w-0 space-y-3 rounded-xl border border-border bg-muted/40 p-4" aria-label={title}>
            <header>
                <h2 className="font-medium">{title}</h2>
                {caption && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{caption}</p>}
            </header>
            {children}
        </section>
    );
}

export function PreviewRows({ rows }: { rows: { label: string; value: ReactNode }[] }) {
    if (!rows.length) return <p className="text-sm text-muted-foreground">กรอกข้อมูลเพื่อดูตัวอย่าง</p>;
    return (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            {rows.map(({ label, value }, i) => (
                <div className="contents" key={i}>
                    <dt className="break-words text-muted-foreground">{label}</dt>
                    <dd className="whitespace-pre-wrap break-words">{value}</dd>
                </div>
            ))}
        </dl>
    );
}
