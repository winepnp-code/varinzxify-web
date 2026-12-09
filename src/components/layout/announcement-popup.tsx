"use client";

import { Megaphone } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";

const KEY = "vzx-ann-hide";
const today = () => new Date().toLocaleDateString("en-CA");

/**
 * ป๊อปอัปประกาศตอนเข้าเว็บ: แสดงครั้งเดียวต่อการเปิดเว็บ และกด "ไม่แสดงอีกวันนี้" ได้
 * ใช้ Modal กลาง (components/ui/overlay/modal.tsx) → สีตามธีม, Esc/คลิกฉากหลังปิดได้
 */
export default function AnnouncementPopup({
    announcement,
}: {
    announcement: { id: string; message: string; link: string | null };
}) {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        try {
            if (localStorage.getItem(KEY) === `${announcement.id}:${today()}`) return;
            if (sessionStorage.getItem(KEY) === announcement.id) return;
            sessionStorage.setItem(KEY, announcement.id);
        } catch {
            return;
        }
        // หน่วงนิดหน่อยให้หน้าเว็บโหลดเสร็จก่อนค่อยเด้ง
        const t = window.setTimeout(() => setOpen(true), 800);
        return () => window.clearTimeout(t);
    }, [announcement.id]);

    const close = (forToday = false) => {
        if (forToday) {
            try {
                localStorage.setItem(KEY, `${announcement.id}:${today()}`);
            } catch {}
        }
        setOpen(false);
    };

    return (
        <Modal
            open={open}
            onOpenChange={(o) => !o && close()}
            size="sm"
            title={
                <span className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-full bg-pastel-lavender text-primary">
                        <Megaphone className="size-5" aria-hidden="true" />
                    </span>
                    ประกาศจากร้าน
                </span>
            }
            footer={
                <div className="flex w-full flex-col gap-2">
                    {announcement.link ? (
                        <Link
                            href={announcement.link}
                            onClick={() => close()}
                            className={buttonVariants({ className: "w-full" })}
                        >
                            ดูรายละเอียด
                        </Link>
                    ) : (
                        <Button onClick={() => close()}>รับทราบ</Button>
                    )}
                    <button
                        type="button"
                        onClick={() => close(true)}
                        className="text-xs text-muted-foreground underline-offset-4 hover:underline"
                    >
                        ไม่แสดงอีกวันนี้
                    </button>
                </div>
            }
        >
            <p className="whitespace-pre-line text-sm text-muted-foreground">{announcement.message}</p>
        </Modal>
    );
}
