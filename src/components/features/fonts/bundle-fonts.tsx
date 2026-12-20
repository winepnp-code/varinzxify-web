"use client";

import { ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DEFAULT_SAMPLE } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import type { FontCard } from "@api/modules/fonts";

import { useFontFace } from "./use-font-face";

/**
 * หน้าชุดฟอนต์: "พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์" + รายการฟอนต์ในชุด (กดไปหน้าฟอนต์แต่ละตัวได้)
 * ข้อมูลจาก API fonts/font.service.ts detail → bundle_fonts · ใช้ใน app/(main)/fonts/[slug]/page.tsx
 */
export function BundleFonts({ fonts }: { fonts: FontCard[] }) {
    const [text, setText] = useState("");
    return (
        <section aria-labelledby="bundle-fonts" className="space-y-4">
            <h2 id="bundle-fonts" className="flex items-center gap-2.5 text-2xl sm:text-[1.7rem]">
                ฟอนต์ในชุดนี้
                <Badge tone="neutral">{fonts.length} ฟอนต์</Badge>
            </h2>
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <label htmlFor="bundle-try" className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                    <Sparkles className="size-4 text-primary" aria-hidden="true" />
                    พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์ในชุด
                </label>
                <Input
                    id="bundle-try"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={60}
                    placeholder="พิมพ์ข้อความที่อยากลอง"
                    className="text-base"
                />
            </div>
            <ul className="flex flex-col gap-3">
                {fonts.map((f) => (
                    <BundleRow key={f.id} font={f} text={text} />
                ))}
            </ul>
        </section>
    );
}

function BundleRow({ font, text }: { font: FontCard; text: string }) {
    const ref = useRef<HTMLLIElement>(null);
    const family = useFontFace(font.preview_path, ref);
    return (
        <li ref={ref}>
            <Link
                href={`/fonts/${font.slug}`}
                className="group relative flex flex-col gap-1.5 rounded-2xl border border-border bg-card px-5 py-4 transition-[border-color,box-shadow] hover:border-ring/60 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
                <span
                    className={cn(
                        "break-words pe-10 text-3xl transition-opacity sm:text-4xl",
                        !family && font.preview_path && "opacity-40",
                    )}
                    style={family ? { fontFamily: `"${family}"` } : undefined}
                >
                    {text.trim() || font.sample_text || DEFAULT_SAMPLE}
                </span>
                <span className="text-sm text-muted-foreground group-hover:text-primary">{font.name}</span>
                <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                    <span className="sr-only">เปิดหน้าฟอนต์ {font.name}</span>
                </span>
            </Link>
        </li>
    );
}
