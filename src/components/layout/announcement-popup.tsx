"use client";

import { Megaphone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { publicImageUrl } from "@/lib/storage-url";

const KEY = "vzx-ann-hide";
const today = () => new Date().toLocaleDateString("en-CA");

/** รูปสูงได้ไม่เกินนี้: เหลือที่ให้ปุ่มด้านล่างเสมอ แม้มือถือแนวนอน (กล่อง Modal สูงสุด 85dvh) */
const MAX_H = "min(65dvh, 85dvh - 8.5rem)";

/** โหลดรูปให้เสร็จก่อนเด้ง (ไม่เห็นรูปค่อย ๆ โผล่/กล่องกระตุก) → คืนสัดส่วน กว้าง÷สูง · โหลดไม่ได้ = null */
const loadRatio = (src: string) =>
    new Promise<number | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth / img.naturalHeight || null);
        img.onerror = () => resolve(null);
        img.src = src;
    });

/**
 * ป๊อปอัปประกาศตอนเข้าเว็บ: แสดงครั้งเดียวต่อการเปิดเว็บ และกด "ไม่แสดงอีกวันนี้" ได้
 * - มีรูป (image_path จาก /admin/r/announcements) = โชว์รูปเต็มกล่อง กดรูปไปที่ลิงก์ได้ · ไม่มีรูป/รูปโหลดไม่ได้ = ข้อความ
 * - ใช้ Modal กลาง (components/ui/overlay/modal.tsx) → สีตามธีม, Esc/คลิกฉากหลังปิดได้
 */
export default function AnnouncementPopup({
    announcement,
}: {
    announcement: { id: string; message: string; link: string | null; image_path?: string | null };
}) {
    const [open, setOpen] = useState(false);
    const [ratio, setRatio] = useState<number | null>(null);
    const src = publicImageUrl(announcement.image_path);
    // เปลี่ยนรูปใหม่ = นับเป็นประกาศใหม่ คนที่เคยกดซ่อนจะเห็นรูปใหม่
    const id = announcement.image_path ? `${announcement.id}/${announcement.image_path}` : announcement.id;

    // ไม่เด้งทับหน้าสั่งซื้อ/จ่ายเงิน (ลูกค้าที่กดเร็วไปถึงก่อนประกาศเด้ง) · เปิดเว็บมาที่หน้านั้นเลย = รอเด้งหน้าถัดไป
    const paying = /^\/(checkout|payment)(\/|$)/.test(usePathname());

    useEffect(() => {
        if (paying) return;
        try {
            if (localStorage.getItem(KEY) === `${id}:${today()}`) return;
            if (sessionStorage.getItem(KEY) === id) return;
            sessionStorage.setItem(KEY, id);
        } catch {
            return;
        }
        let alive = true;
        // หน่วงนิดหน่อยให้หน้าเว็บโหลดเสร็จก่อนค่อยโหลดรูปและเด้ง
        const t = window.setTimeout(async () => {
            const r = src ? await loadRatio(src) : null;
            if (!alive) return;
            setRatio(r);
            setOpen(true);
        }, 800);
        return () => {
            alive = false;
            window.clearTimeout(t);
        };
    }, [id, src, paying]);

    const close = (forToday = false) => {
        if (forToday) {
            try {
                localStorage.setItem(KEY, `${id}:${today()}`);
            } catch {}
        }
        setOpen(false);
    };

    // eslint-disable-next-line @next/next/no-img-element -- รูปถูกย่อเป็น WebP ตั้งแต่ตอนอัปโหลดแล้ว
    const picture = src && ratio && <img src={src} alt={announcement.message} className="block size-full object-contain" />;

    return (
        <Modal
            open={open}
            onOpenChange={(o) => !o && close()}
            size="sm"
            // กล่องกว้างพอดีรูป · แนวนอนกว้างได้มากกว่าแนวตั้ง
            width={
                ratio ? `max(15rem, min(${ratio > 1.2 ? "40rem" : "27rem"}, (${MAX_H}) * ${ratio.toFixed(4)}))` : undefined
            }
            media={
                picture && ratio ? (
                    <div className="mx-auto max-w-full" style={{ aspectRatio: ratio, maxHeight: MAX_H }}>
                        {announcement.link ? (
                            <Link href={announcement.link} onClick={() => close()} className="block size-full">
                                {picture}
                            </Link>
                        ) : (
                            picture
                        )}
                    </div>
                ) : undefined
            }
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
            {picture ? null : (
                <p className="whitespace-pre-line text-sm text-muted-foreground">{announcement.message}</p>
            )}
        </Modal>
    );
}
