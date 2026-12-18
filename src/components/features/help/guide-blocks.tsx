import { ArrowRight, Info, Lightbulb, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import type { HelpBlock } from "@/content/guides/types";
import { cn } from "@/lib/utils";

import TourButton from "./tour-button";
import { tourSteps } from "./tour-store";

/**
 * แสดงเนื้อหาคู่มือทีละ block (ใช้ทั้งหน้าบทความ, Sheet "วิธีใช้หน้านี้" และพรีวิวในหน้าเขียนบทความ)
 * ขั้นตอน = การ์ดตัวเลขเรียงต่อกันเป็นเส้นทาง · มีปุ่ม "พาไปดู" เมื่อขั้นนั้นระบุหน้า/ปุ่ม
 * เพิ่มชนิด block ใหม่: varinzxify-api/src/modules/help/dtos/help.dto.ts แล้วเพิ่มกรณีในไฟล์นี้
 */
export default function GuideBlocks({
    title,
    blocks,
    compact = false,
    onTourStart,
}: {
    title: string;
    blocks: HelpBlock[];
    /** แบบย่อในแผงข้าง (ตัวอักษรเล็กลง) */
    compact?: boolean;
    onTourStart?: () => void;
}) {
    const steps = tourSteps(blocks);
    let stepNo = 0;

    return (
        <div className={cn("flex flex-col", compact ? "gap-2 text-sm" : "gap-3")}>
            {blocks.map((block, i) => {
                switch (block.type) {
                    case "text":
                        return (
                            <p key={i} className="leading-relaxed text-muted-foreground">
                                {block.text}
                            </p>
                        );
                    case "step": {
                        const index = stepNo++;
                        return (
                            <div key={i} className="vz-guide-step flex gap-3">
                                <span
                                    className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                                    aria-hidden="true"
                                >
                                    {index + 1}
                                </span>
                                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 pt-0.5">
                                    <p className="min-w-0 flex-1 basis-56">
                                        <span className="sr-only">ขั้นที่ {index + 1}: </span>
                                        {block.text}
                                    </p>
                                    {block.target ? (
                                        <TourButton title={title} steps={steps} index={index} onStart={onTourStart} />
                                    ) : (
                                        block.href && (
                                            <Link
                                                href={block.href}
                                                onClick={onTourStart}
                                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                            >
                                                ไปที่หน้านี้ <ArrowRight className="size-3.5" aria-hidden="true" />
                                            </Link>
                                        )
                                    )}
                                </div>
                            </div>
                        );
                    }
                    case "tip":
                        return (
                            <Callout key={i} tone="tip" label="เคล็ดลับ">
                                {block.text}
                            </Callout>
                        );
                    case "warning":
                        return (
                            <Callout key={i} tone="warning" label="ข้อควรระวัง">
                                {block.text}
                            </Callout>
                        );
                    case "info":
                        return (
                            <Callout key={i} tone="info" label="ข้อมูลเพิ่มเติม">
                                {block.text}
                            </Callout>
                        );
                    case "faq":
                        return (
                            <details key={i} className="group rounded-xl border border-border bg-card px-3 py-2">
                                <summary className="cursor-pointer font-medium marker:text-primary">{block.q}</summary>
                                <p className="mt-1 text-muted-foreground">{block.a}</p>
                            </details>
                        );
                    default:
                        return null;
                }
            })}
        </div>
    );
}

const TONES = {
    tip: { icon: Lightbulb, className: "bg-success/10 text-success" },
    warning: { icon: TriangleAlert, className: "bg-warning/10 text-warning" },
    info: { icon: Info, className: "bg-primary/10 text-primary" },
} as const;

/** กล่องสีตามชนิด (เคล็ดลับ / ข้อควรระวัง / ข้อมูลเพิ่ม) */
function Callout({ tone, label, children }: { tone: keyof typeof TONES; label: string; children: ReactNode }) {
    const { icon: Icon, className } = TONES[tone];
    return (
        <div className={cn("flex gap-2 rounded-xl px-3 py-2", className)}>
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p className="text-foreground">
                <span className="sr-only">{label}: </span>
                {children}
            </p>
        </div>
    );
}
