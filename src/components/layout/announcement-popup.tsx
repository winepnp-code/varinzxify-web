"use client";

import { Megaphone, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

const KEY = "vzx-ann-hide";
const today = () => new Date().toLocaleDateString("en-CA");

/** ป๊อปอัปประกาศตอนเข้าเว็บ: แสดงครั้งเดียวต่อการเปิดเว็บ และกด "ไม่แสดงอีกวันนี้" ได้ */
export default function AnnouncementPopup({
    announcement,
}: {
    announcement: { id: string; message: string; link: string | null };
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const [shown, setShown] = useState(false);
    useEffect(() => {
        try {
            if (localStorage.getItem(KEY) === `${announcement.id}:${today()}`) return;
            if (sessionStorage.getItem(KEY) === announcement.id) return;
            sessionStorage.setItem(KEY, announcement.id);
        } catch {
            return;
        }
        const t = window.setTimeout(() => {
            ref.current?.showModal();
            setShown(true);
        }, 800);
        return () => window.clearTimeout(t);
    }, [announcement.id]);
    const close = (forToday = false) => {
        if (forToday) {
            try {
                localStorage.setItem(KEY, `${announcement.id}:${today()}`);
            } catch {}
        }
        ref.current?.close();
        setShown(false);
    };
    return (
        <dialog
            ref={ref}
            onClose={() => setShown(false)}
            onClick={(e) => e.target === e.currentTarget && close()}
            aria-labelledby="ann-title"
            className="m-auto w-[min(92vw,26rem)] rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
        >
            {shown && (
                <div className="relative flex flex-col items-center gap-4 p-6 text-center">
                    <button
                        type="button"
                        onClick={() => close()}
                        aria-label="ปิด"
                        className="absolute right-3 top-3 rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                    >
                        <X className="size-5" aria-hidden="true" />
                    </button>
                    <span className="grid size-14 place-items-center rounded-full bg-pastel-lavender text-primary">
                        <Megaphone className="size-7" aria-hidden="true" />
                    </span>
                    <h2 id="ann-title" className="text-xl">
                        ประกาศจากร้าน
                    </h2>
                    <p className="whitespace-pre-line text-sm text-muted-foreground">{announcement.message}</p>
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
                </div>
            )}
        </dialog>
    );
}
