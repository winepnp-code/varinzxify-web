"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { DEFAULT_SAMPLE, familyBg, familyLabel } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import type { FontCard as FontCardData } from "@api/modules/fonts";

import { useFontFace } from "./use-font-face";

/**
 * การ์ดฟอนต์ (หน้าตาเดียวกับการ์ดสินค้าของร้าน products/product-card.tsx: ขอบบาง พื้น card ยกตัวตอนชี้)
 *   ด้านบน = แถบสีพาสเทลของเครือ แสดงข้อความด้วยฟอนต์จริง (ไฟล์ตัวอย่าง) · ด้านล่าง = เครือ ชื่อ ราคาเริ่มต้น
 * ใช้ใน font-store.tsx (กริด/แถวแนะนำ /fonts), bundle-fonts.tsx และหน้าฟอนต์ (ฟอนต์อื่นในเครือ) · กด → /fonts/[slug]
 * text = ข้อความที่ลูกค้าพิมพ์ในช่อง "พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์"
 */
export function FontCard({ font, text, className }: { font: FontCardData; text?: string; className?: string }) {
    const ref = useRef<HTMLAnchorElement>(null);
    const family = useFontFace(font.preview_path, ref);
    const sample = text?.trim() || font.sample_text || DEFAULT_SAMPLE;
    return (
        <Link
            ref={ref}
            href={`/fonts/${font.slug}`}
            className={cn(
                "group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-ring/60 hover:shadow-lg focus-visible:ring-[3px] focus-visible:ring-ring/50",
                className,
            )}
        >
            <div
                className={cn(
                    "relative grid min-h-28 place-items-center px-3 pb-4 pt-9 sm:min-h-36 sm:px-5 sm:pb-5",
                    familyBg(font.family?.color, font.name.length),
                )}
            >
                <span className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
                    {font.is_bundle && <Badge tone="lavender">ชุด {font.bundle_count} ฟอนต์</Badge>}
                    {font.featured && <Badge tone="peach">แนะนำ</Badge>}
                </span>
                {/* ข้อความตัวอย่าง: ระหว่างโหลดไฟล์ฟอนต์ใช้ฟอนต์ปกติ (จางลง) */}
                <p
                    className={cn(
                        "line-clamp-2 w-full break-words text-center text-2xl leading-tight transition-opacity sm:text-3xl",
                        !family && font.preview_path && "opacity-40",
                    )}
                    style={family ? { fontFamily: `"${family}"` } : undefined}
                >
                    {sample}
                </p>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1 p-3 sm:p-3.5">
                <p className="text-xs text-muted-foreground">{font.family ? familyLabel(font.family.name) : "ฟอนต์"}</p>
                <h3 className="line-clamp-1 font-sans text-base font-bold group-hover:text-primary">{font.name}</h3>
                <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
                    {font.from_price_satang !== null && (
                        <span className="text-sm">
                            <span className="text-muted-foreground">เริ่ม </span>
                            <Price satang={font.from_price_satang} original={font.original_price_satang} />
                        </span>
                    )}
                    {font.rating_count > 0 && (
                        <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                            <Star className="size-3.5 fill-current text-warning" aria-hidden="true" />
                            {font.rating_avg.toFixed(1)}
                            <span className="sr-only">คะแนนจาก {font.rating_count} รีวิว</span>
                        </span>
                    )}
                </div>
            </div>
        </Link>
    );
}
