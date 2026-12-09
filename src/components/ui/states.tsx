import { CircleAlert, CircleCheck, Inbox } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** สถานะมาตรฐานทุกหน้า: ว่าง / ผิดพลาด / สำเร็จ (Loading ใช้ loading.tsx + Skeleton) */
export function EmptyState({
    title = "ยังไม่มีรายการ",
    hint,
    action,
}: {
    title?: string;
    hint?: string;
    action?: { href: string; label: string };
}) {
    return (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-pastel-lavender text-accent-foreground">
                <Inbox className="size-5" aria-hidden="true" />
            </span>
            <p className="font-display text-lg">{title}</p>
            {hint && <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>}
            {action && (
                <Link href={action.href} className={cn(buttonVariants({ variant: "soft", size: "sm" }), "mt-1")}>
                    {action.label}
                </Link>
            )}
        </div>
    );
}

export function ErrorState({
    title = "เกิดข้อผิดพลาด",
    hint = "กรุณาลองใหม่อีกครั้ง หากยังพบปัญหาติดต่อร้านทาง LINE",
    children,
}: {
    title?: string;
    hint?: string;
    children?: ReactNode;
}) {
    return (
        <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-xl bg-pastel-peach/60 px-6 py-10 text-center"
        >
            <CircleAlert className="size-6 text-warning" aria-hidden="true" />
            <p className="font-display text-lg">{title}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>
            {children}
        </div>
    );
}

export function SuccessState({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
    return (
        <div
            role="status"
            className="flex flex-col items-center gap-3 rounded-xl bg-pastel-mint/70 px-6 py-10 text-center"
        >
            <CircleCheck className="size-7 text-success" aria-hidden="true" />
            <p className="font-display text-xl">{title}</p>
            {hint && <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>}
            {children}
        </div>
    );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
    return (
        <header className="flex flex-col gap-1.5 pb-6 pt-8 sm:pt-12">
            <h1 className="text-3xl sm:text-4xl">{title}</h1>
            {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
        </header>
    );
}
