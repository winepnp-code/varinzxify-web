"use client";

import { ArrowUpRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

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
        <section aria-labelledby="bundle-fonts" className="space-y-6">
            <div className="relative rounded-[2rem] border-[3px] border-foreground bg-pastel-mint p-5 pt-7">
                <span className="absolute -top-4 left-6 inline-flex -rotate-3 items-center gap-1 rounded-xl border-2 border-foreground bg-pastel-peach px-3 py-1 text-sm font-bold">
                    <Sparkles className="size-4" aria-hidden="true" />
                    พิมพ์ทีเดียว เปลี่ยนทุกฟอนต์!
                </span>
                <label htmlFor="bundle-try" className="sr-only">
                    ทดลองพิมพ์
                </label>
                <input
                    id="bundle-try"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={60}
                    placeholder="ทดลองพิมพ์…"
                    className="w-full rounded-2xl border-[3px] border-foreground bg-card px-5 py-4 text-lg outline-none focus:ring-2 focus:ring-primary"
                />
            </div>
            <h2 id="bundle-fonts" className="flex items-center gap-3 text-2xl">
                ฟอนต์ในชุดนี้
                <span className="rounded-full bg-foreground px-3 py-0.5 text-sm font-semibold text-background">
                    {fonts.length} ฟอนต์
                </span>
            </h2>
            <ul className="flex flex-col gap-4">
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
                className="group relative flex flex-col gap-2 rounded-[1.75rem] border-[3px] border-foreground bg-card px-6 py-5 hover:bg-muted"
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
                <span className="text-sm font-semibold text-muted-foreground">{font.name}</span>
                <span className="absolute right-4 top-4 grid size-10 place-items-center rounded-full border-2 border-border bg-background group-hover:border-foreground">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                    <span className="sr-only">เปิดหน้าฟอนต์ {font.name}</span>
                </span>
            </Link>
        </li>
    );
}
