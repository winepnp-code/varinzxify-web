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

export const SAMPLE_MESSAGE = "ชุดใหม่ของฉันเป็นไงบ้าง";

export type Outfit = Partial<Record<DiscordKind, DiscordProduct>>;

/** หน้าตาที่กำลังลอง: ของที่ใส่ + รูป/ชื่อ/ข้อความของลูกค้า (อยู่ในเครื่องลูกค้าเท่านั้น) */
export type Look = { outfit: Outfit; avatar: string | null; banner: string | null; name: string; message: string };

const nameOf = (look: Look) => look.name.trim() || "ชื่อของคุณ";

/** รูปโปรไฟล์พร้อมกรอบที่กำลังลอง */
function WornAvatar({ look, className }: { look: Look; className: string }) {
    const decoration = look.outfit.decoration?.image_url;
    return (
        <span className={cn("relative block shrink-0", className)}>
            <Avatar image={look.avatar} className="size-full" />
            {decoration && <Art key={decoration} src={animatedDecoration(decoration)} still={decoration}
                className="absolute -inset-[10%] size-[120%] max-w-none" />}
        </span>
    );
}

/** การ์ดโปรไฟล์: แบนเนอร์ รูป+กรอบ เอฟเฟกต์ และกรอบนอก */
export function DiscordProfileCard({ look }: { look: Look }) {
    const { bundle, effect, frame } = look.outfit;
    return (
        <div className="space-y-3">
            {bundle?.image_url && (
                <div className="grid aspect-[2/1] place-items-center rounded-2xl border border-border bg-muted">
                    <Art key={bundle.sku} src={bundle.image_url} className="size-full object-contain p-2" />
                </div>
            )}
            <div className="relative mx-auto w-full max-w-72 px-2 py-1">
                <div className="relative min-h-96 overflow-hidden rounded-2xl border border-border bg-card">
                    <div className="h-28 bg-gradient-to-r from-primary/70 to-accent">
                        {look.banner && (
                            // eslint-disable-next-line @next/next/no-img-element -- รูปที่ลูกค้าเลือกจากเครื่อง (blob:) ไม่ได้อัปโหลด
                            <img src={look.banner} alt="" className="size-full object-cover" />
                        )}
                    </div>
                    {/* รูปและชื่ออยู่เหนือเอฟเฟกต์ เพื่อให้ยังเห็นว่ากรอบเข้ากับรูปไหม */}
                    <div className="relative z-10 -mt-10 space-y-3 px-4 pb-4">
                        <span className="relative block w-fit rounded-full border-4 border-card">
                            <WornAvatar look={look} className="size-20" />
                            <span className="absolute right-0 bottom-0 size-5 rounded-full border-4 border-card bg-success" aria-hidden="true" />
                        </span>
                        <div className={cn("w-fit max-w-full", effect && "rounded-xl bg-card/80 px-3 py-1")}>
                            <p className="truncate text-lg font-semibold">{nameOf(look)}</p>
                            <p className="text-xs text-muted-foreground">ออนไลน์</p>
                        </div>
                        <div className="space-y-2 rounded-xl bg-muted p-3" aria-hidden="true">
                            <span className="block h-2 w-3/4 rounded-full bg-muted-foreground/25" />
                            <span className="block h-2 w-1/2 rounded-full bg-muted-foreground/25" />
                        </div>
                    </div>
                    {effect?.image_url && <Art key={effect.sku} src={effect.image_url}
                        className="pointer-events-none absolute inset-0 size-full object-cover object-top" />}
                </div>
                {frame?.image_url && <Art key={frame.sku} src={frame.image_url}
                    className="pointer-events-none absolute inset-0 size-full object-fill" />}
            </div>
        </div>
    );
}

/** แถวในรายชื่อสมาชิก: ที่ที่ป้ายชื่อแสดงจริงบน Discord */
export function DiscordMemberRow({ look }: { look: Look }) {
    const nameplate = look.outfit.nameplate?.image_url;
    const video = nameplate ? nameplateVideo(nameplate) : null;
    return (
        <div className="relative flex h-14 w-full items-center gap-3 overflow-hidden rounded-xl border border-border bg-card px-3">
            {nameplate && <Art key={nameplate} src={nameplate} className="absolute inset-0 size-full object-cover object-right" />}
            {video && <video key={video} src={video} autoPlay muted loop playsInline aria-hidden="true"
                className="absolute inset-0 size-full object-cover object-right motion-reduce:hidden" />}
            <span className="relative"><WornAvatar look={look} className="size-9" /></span>
            <span className="relative min-w-0">
                <span className="block truncate text-sm font-medium">{nameOf(look)}</span>
                <span className="block truncate text-xs text-muted-foreground">ในช่องสำหรับพูด</span>
            </span>
        </div>
    );
}

/** ข้อความในห้องแชท: เห็นกรอบโปรไฟล์ตอนคุยจริง */
export function DiscordChatRow({ look }: { look: Look }) {
    return (
        <div className="flex gap-3 rounded-xl border border-border bg-card p-3">
            <WornAvatar look={look} className="size-10" />
            <div className="min-w-0 flex-1">
                <p className="flex items-baseline gap-2">
                    <span className="truncate text-sm font-semibold">{nameOf(look)}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">วันนี้ เวลา 20:15</span>
                </p>
                <p className="break-words text-sm">{look.message.trim() || SAMPLE_MESSAGE}</p>
            </div>
        </div>
    );
}
