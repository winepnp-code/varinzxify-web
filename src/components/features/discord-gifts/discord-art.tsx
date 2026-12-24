"use client";

import { Gift, UserRound } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { animatedDecoration, type DiscordKind, type DiscordProduct, nameplateVideo } from "./kinds";

/** ภาพจาก Discord CDN โหลดตรง (อนุญาตไว้ใน CSP next.config.ts) */
function Art({ src, still, className, onError }: { src: string; still?: string; className?: string; onError?: () => void }) {
    return (
        <picture className="contents">
            {/* ผู้ใช้ที่ปิดภาพเคลื่อนไหวได้ภาพนิ่ง */}
            {still && still !== src && <source media="(prefers-reduced-motion: reduce)" srcSet={still} />}
            {/* eslint-disable-next-line @next/next/no-img-element -- ภาพจาก Discord CDN */}
            <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={onError} className={className} />
        </picture>
    );
}

function Avatar({ image, className }: { image?: string | null; className?: string }) {
    return (
        <span className={cn("grid place-items-center overflow-hidden rounded-full bg-secondary text-secondary-foreground", className)}>
            {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- รูปที่ลูกค้าเลือกจากเครื่อง (blob:) ไม่ได้อัปโหลด
                <img src={image} alt="" className="size-full object-cover" />
            ) : <UserRound className="size-1/2" aria-hidden="true" />}
        </span>
    );
}

/** รูปย่อบนการ์ดสินค้า จัดวางตามชนิดของตกแต่ง */
export function DiscordThumb({ kind, image }: { kind: DiscordKind; image: string | null }) {
    const [failed, setFailed] = useState(false);
    if (!image || failed) return <Gift className="size-9 text-primary" aria-hidden="true" />;
    const onError = () => setFailed(true);
    if (kind === "decoration") return (
        <span className="relative grid size-3/4 place-items-center">
            <Avatar className="size-[83%]" />
            <Art src={image} onError={onError} className="absolute inset-0 size-full" />
        </span>
    );
    if (kind === "nameplate") return (
        <span className="relative flex h-14 w-[92%] items-center gap-2 overflow-hidden rounded-lg bg-card px-2">
            <Art src={image} onError={onError} className="absolute inset-0 size-full object-cover object-right" />
            <Avatar className="relative size-9 shrink-0" />
            <span className="relative h-2 w-1/3 rounded-full bg-muted-foreground/40" />
        </span>
    );
    if (kind === "frame") return (
        <span className="relative h-[88%] w-1/2 rounded-lg bg-card">
            <Art src={image} onError={onError} className="absolute inset-0 size-full object-fill" />
        </span>
    );
    return <Art src={image} onError={onError} className="size-full object-contain p-2" />;
}

export type Outfit = Partial<Record<DiscordKind, DiscordProduct>>;

/** ตัวอย่างการ์ดโปรไฟล์ + แถวรายชื่อ พร้อมของที่กำลังลองสวม (แสดงในเครื่องลูกค้าเท่านั้น) */
export function DiscordProfilePreview({ outfit, avatar, name }: { outfit: Outfit; avatar: string | null; name: string }) {
    const decoration = outfit.decoration?.image_url;
    const nameplate = outfit.nameplate?.image_url;
    const video = nameplate ? nameplateVideo(nameplate) : null;
    const displayName = name.trim() || "ชื่อของคุณ";
    const wornAvatar = (size: string) => (
        <span className={cn("relative block shrink-0", size)}>
            <Avatar image={avatar} className="size-full" />
            {decoration && <Art key={decoration} src={animatedDecoration(decoration)} still={decoration}
                className="absolute -inset-[10%] size-[120%] max-w-none" />}
        </span>
    );
    return (
        <div className="space-y-3">
            {outfit.bundle?.image_url && (
                <div className="grid aspect-[2/1] place-items-center rounded-2xl border border-border bg-muted">
                    <Art key={outfit.bundle.sku} src={outfit.bundle.image_url} className="size-full object-contain p-2" />
                </div>
            )}
            <div className="relative mx-auto w-full max-w-72 px-2 py-1">
                <div className="relative min-h-96 overflow-hidden rounded-2xl border border-border bg-card">
                    <div className="h-24 bg-gradient-to-r from-primary/70 to-accent" />
                    {/* รูปและชื่ออยู่เหนือเอฟเฟกต์ เพื่อให้ยังเห็นว่ากรอบเข้ากับรูปไหม */}
                    <div className="relative z-10 -mt-10 space-y-3 px-4 pb-4">
                        <span className="block w-fit rounded-full border-4 border-card">{wornAvatar("size-20")}</span>
                        <div>
                            <p className="truncate text-lg font-semibold">{displayName}</p>
                            <p className="text-xs text-muted-foreground">ตัวอย่างโปรไฟล์</p>
                        </div>
                        <div className="space-y-2 rounded-xl bg-muted p-3" aria-hidden="true">
                            <span className="block h-2 w-3/4 rounded-full bg-muted-foreground/25" />
                            <span className="block h-2 w-1/2 rounded-full bg-muted-foreground/25" />
                        </div>
                    </div>
                    {outfit.effect?.image_url && <Art key={outfit.effect.sku} src={outfit.effect.image_url}
                        className="pointer-events-none absolute inset-0 size-full object-cover object-top" />}
                </div>
                {outfit.frame?.image_url && <Art key={outfit.frame.sku} src={outfit.frame.image_url}
                    className="pointer-events-none absolute inset-0 size-full object-fill" />}
            </div>
            <div className="relative mx-auto flex h-14 w-full max-w-72 items-center gap-3 overflow-hidden rounded-xl border border-border bg-card px-3">
                {nameplate && <Art key={nameplate} src={nameplate} className="absolute inset-0 size-full object-cover object-right" />}
                {video && <video key={video} src={video} autoPlay muted loop playsInline aria-hidden="true"
                    className="absolute inset-0 size-full object-cover object-right motion-reduce:hidden" />}
                <span className="relative">{wornAvatar("size-9")}</span>
                <span className="relative truncate text-sm font-medium">{displayName}</span>
            </div>
        </div>
    );
}
