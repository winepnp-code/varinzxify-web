"use client";

import { MessageCircle, X } from "lucide-react";
import { useState } from "react";

import { AppIcon } from "@/components/ui/app-icon";
import { BRAND_COLORS } from "@/components/ui/brand-icons";
import { CONTACT_META, type ContactChannel, channelHref } from "@/lib/contact";
import { cn } from "@/lib/utils";

/** ปุ่มติดต่อลอยมุมขวาล่าง กดแล้วกางทุกช่องทาง (speed-dial) · ตำแหน่งจอ/ซ่อน-แสดง จัดโดย floating-dock.tsx */
export default function FloatingContact({ channels }: { channels: ContactChannel[] }) {
    const [open, setOpen] = useState(false);
    if (channels.length === 0) return null;
    return (
        <div className="flex flex-col items-end gap-2">
            {open && (
                <ul className="flex flex-col items-end gap-2" aria-label="ช่องทางติดต่อ">
                    {channels.map((c, i) => (
                        <li
                            key={i}
                            className="animate-in fade-in slide-in-from-bottom-2"
                            style={{ animationDelay: `${i * 30}ms` }}
                        >
                            <a
                                href={channelHref(c)}
                                target={c.type === "phone" || c.type === "email" ? undefined : "_blank"}
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 rounded-full bg-card py-1.5 pl-4 pr-1.5 text-sm font-medium shadow-lg ring-1 ring-border hover:ring-primary"
                            >
                                {c.label}
                                <span
                                    className="grid size-9 place-items-center rounded-full text-white"
                                    style={{ background: BRAND_COLORS[c.type] }}
                                >
                                    <AppIcon name={c.icon || CONTACT_META[c.type].icon} className="size-5" />
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            )}
            <button
                type="button"
                aria-expanded={open}
                aria-label={open ? "ปิดช่องทางติดต่อ" : "ติดต่อร้าน"}
                onClick={() => setOpen((o) => !o)}
                className={cn(
                    "grid size-12 place-items-center rounded-full bg-primary lg:size-14 text-primary-foreground shadow-xl transition hover:scale-105",
                    !open && "animate-[pulse_3s_ease-in-out_infinite]",
                )}
            >
                {open ? (
                    <X className="size-6" aria-hidden="true" />
                ) : (
                    <MessageCircle className="size-6" aria-hidden="true" />
                )}
            </button>
        </div>
    );
}
