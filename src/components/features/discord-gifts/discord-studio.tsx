"use client";

import { ImageUp, RotateCcw } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import { DiscordChatRow, DiscordMemberRow, DiscordProfileCard, type Look, SAMPLE_MESSAGE } from "./discord-art";
import { DiscordSlot } from "./discord-slot";
import type { DiscordKind, DiscordProduct } from "./kinds";

const SLOTS: DiscordKind[] = ["nameplate", "decoration", "effect", "frame", "bundle"];

/** ปุ่มเลือกรูปจากเครื่อง → URL ชั่วคราวในเบราว์เซอร์ (ไม่อัปโหลด) */
function PickImage({ label, onPick }: { label: string; onPick: (url: string) => void }) {
    return (
        <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "flex-1 cursor-pointer px-3 focus-within:ring-[3px] focus-within:ring-ring/60")}>
            <ImageUp aria-hidden="true" />{label}
            <input type="file" accept="image/*" className="sr-only" aria-label={`เลือก${label}เพื่อลองสวม`} onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onPick(URL.createObjectURL(file));
                event.target.value = "";
            }} />
        </label>
    );
}

/**
 * ห้องลองสวมเต็มรูปแบบ: เลือกของ 5 หมวด | การ์ดโปรไฟล์ | รายชื่อสมาชิก แชท และสรุปราคา
 * จอใหญ่ 3 คอลัมน์ · มือถือเรียงลงมาโดยให้การ์ดโปรไฟล์อยู่บนสุด · ข้อมูลอยู่ที่ discord-gift-shop.tsx
 */
export function DiscordStudio({ open, onOpenChange, look, onLook, onWear, onReset, summary }: {
    open: boolean; onOpenChange: (open: boolean) => void;
    look: Look; onLook: (change: Partial<Omit<Look, "outfit">>) => void;
    onWear: (kind: DiscordKind, item: DiscordProduct | null) => void;
    onReset: () => void;
    summary: ReactNode;
}) {
    const [slot, setSlot] = useState<DiscordKind | null>(null);
    const heading = "mb-2 text-sm font-medium";
    return (
        <Modal open={open} onOpenChange={onOpenChange} title="ห้องลองสวม" description="จับคู่ของตกแต่ง Discord ดูทั้งชุดก่อนซื้อ"
            className="max-h-[94dvh] max-w-6xl">
            <div className="grid items-start gap-6 pb-2 md:grid-cols-2 lg:grid-cols-[18rem_minmax(0,1fr)_19rem]">
                <section aria-label="เลือกของและข้อมูลตัวอย่าง" className="order-2 space-y-3 lg:order-1">
                    {SLOTS.map((kind) => (
                        <DiscordSlot key={kind} kind={kind} worn={look.outfit[kind]} open={slot === kind}
                            onToggle={() => setSlot(slot === kind ? null : kind)} onPick={(item) => onWear(kind, item)} />
                    ))}
                    <label className="block space-y-1 text-sm font-medium">
                        <span>ชื่อที่แสดง</span>
                        <Input value={look.name} maxLength={20} placeholder="ชื่อของคุณ" className="h-11" onChange={(event) => onLook({ name: event.target.value })} />
                    </label>
                    <label className="block space-y-1 text-sm font-medium">
                        <span>ข้อความแชทตัวอย่าง</span>
                        <Input value={look.message} maxLength={120} placeholder={SAMPLE_MESSAGE} className="h-11" onChange={(event) => onLook({ message: event.target.value })} />
                    </label>
                    <div className="flex flex-wrap gap-2">
                        <PickImage label="รูปโปรไฟล์" onPick={(avatar) => onLook({ avatar })} />
                        <PickImage label="รูปแบนเนอร์" onPick={(banner) => onLook({ banner })} />
                    </div>
                    <Button type="button" variant="ghost" size="sm" className="w-full" onClick={onReset}><RotateCcw aria-hidden="true" />เริ่มใหม่ทั้งหมด</Button>
                    <p className="text-xs text-muted-foreground">รูป ชื่อ และข้อความอยู่ในเครื่องคุณเท่านั้น</p>
                </section>
                <section aria-label="ตัวอย่างโปรไฟล์" className="order-1 rounded-2xl bg-muted p-4 md:col-span-2 lg:sticky lg:top-0 lg:order-2 lg:col-span-1 lg:py-6">
                    <DiscordProfileCard look={look} />
                    <p className="mt-3 text-center text-xs text-muted-foreground">ภาพจำลอง ของจริงบน Discord อาจต่างเล็กน้อย</p>
                </section>
                <div className="order-3 space-y-5">
                    <section><h3 className={heading}>ในรายชื่อสมาชิก</h3><DiscordMemberRow look={look} /></section>
                    <section><h3 className={heading}>ในห้องแชท</h3><DiscordChatRow look={look} /></section>
                    <section><h3 className={heading}>ชุดที่เลือก</h3>{summary}</section>
                </div>
            </div>
        </Modal>
    );
}
