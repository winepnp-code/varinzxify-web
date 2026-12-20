"use client";

import Link from "next/link";
import { useRef } from "react";

import { DEFAULT_SAMPLE } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";
import type { FontCard as FontCardData } from "@api/modules/fonts";

import { useFontFace } from "./use-font-face";

/**
 * การ์ดฟอนต์พื้นเข้ม: แสดงข้อความด้วยฟอนต์จริง (ไฟล์ตัวอย่าง) + ป้ายเครือ + ชื่อ + ราคาเริ่มต้น
 * ใช้ใน font-store.tsx (กริด /fonts) และ font-rail.tsx (ฟอนต์อื่นในเครือ) · กด → /fonts/[slug]
 * text = ข้อความที่ลูกค้าพิมพ์ในช่อง "พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์"
 */
export function FontCard({ font, text, className }: { font: FontCardData; text?: string; className?: string }) {
    const ref = useRef<HTMLAnchorElement>(null);
    const family = useFontFace(font.preview_path, ref);
    const sample = text?.trim() || font.sample_text || DEFAULT_SAMPLE;
    const onSale =
        font.original_price_satang && font.from_price_satang && font.original_price_satang > font.from_price_satang;
    return (
        <Link
            ref={ref}
            href={`/fonts/${font.slug}`}
            className={cn(
                "group flex min-h-56 flex-col gap-3 rounded-[1.75rem] bg-foreground p-5 text-background shadow-sm transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                className,
            )}
        >
            <div className="flex flex-wrap gap-1.5">
                {font.family && (
                    <span className="rounded-full bg-background/15 px-2.5 py-1 text-xs font-medium text-pastel-pink">
                        เครือ {font.family.name}
                    </span>
                )}
                {font.is_bundle && (
                    <span className="rounded-full bg-pastel-peach px-2.5 py-1 text-xs font-semibold text-foreground">
                        ชุด {font.bundle_count} ฟอนต์
                    </span>
                )}
            </div>
            {/* ข้อความตัวอย่าง: ระหว่างโหลดไฟล์ฟอนต์ใช้ฟอนต์ปกติ (จางลง) */}
            <p
                className={cn(
                    "line-clamp-2 flex-1 break-words text-3xl leading-tight transition-opacity",
                    !family && font.preview_path && "opacity-40",
                )}
                style={family ? { fontFamily: `"${family}"` } : undefined}
            >
                {sample}
            </p>
            <p className="font-semibold text-pastel-peach group-hover:underline">{font.name}</p>
            {font.from_price_satang !== null && (
                <p className="font-bold">
                    {formatTHB(font.from_price_satang)}
                    {onSale && (
                        <span className="ms-2 text-sm font-normal text-background/60 line-through">
                            {formatTHB(font.original_price_satang!)}
                        </span>
                    )}
                </p>
            )}
        </Link>
    );
}
