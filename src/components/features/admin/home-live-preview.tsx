"use client";

import { Loader2, Maximize2, Monitor, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlay";
import { encodeSections } from "@/lib/section-preview";
import { cn } from "@/lib/utils";

const PHONE = 390;
const DESKTOP = 1280;

/**
 * จำลองหน้าแรกจริงของร้าน (แบนเนอร์ สินค้า สี ข้อมูลจริง) ตามลำดับที่กำลังจัด ก่อนกดบันทึก
 * ใช้ใน sections-manager.tsx · ตัวหน้าอยู่ที่ app/home-design-preview/page.tsx
 */
export function HomeLivePreview({ rows }: { rows: { key: string; enabled: boolean }[] }) {
    const [mobile, setMobile] = useState(true);
    const latest = `/home-design-preview?sections=${encodeSections(rows)}`;
    // ลากผ่านหลายแถวติดกัน → รอให้หยุดก่อนค่อยโหลดใหม่ครั้งเดียว
    const [src, setSrc] = useState(latest);
    useEffect(() => {
        const id = window.setTimeout(() => setSrc(latest), 350);
        return () => window.clearTimeout(id);
    }, [latest]);

    const width = mobile ? PHONE : DESKTOP;
    const sizes = (
        <div className="flex gap-1" role="group" aria-label="ขนาดหน้าจอ">
            <Button type="button" size="sm" variant={mobile ? "soft" : "ghost"} aria-pressed={mobile} onClick={() => setMobile(true)}>
                <Smartphone /> มือถือ
            </Button>
            <Button type="button" size="sm" variant={mobile ? "ghost" : "soft"} aria-pressed={!mobile} onClick={() => setMobile(false)}>
                <Monitor /> คอม
            </Button>
        </div>
    );
    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                {sizes}
                <Modal
                    title="พรีวิวหน้าแรก"
                    description="ยังไม่บันทึก ลูกค้ายังเห็นแบบเดิมจนกว่าจะกดบันทึก"
                    className="max-w-[84rem] bg-background"
                    trigger={
                        <Button type="button" size="sm" variant="outline">
                            <Maximize2 /> ดูจอใหญ่
                        </Button>
                    }
                >
                    <div className="mb-3">{sizes}</div>
                    <StoreFrame src={src} width={width} height="h-[min(64dvh,54rem)]" />
                </Modal>
            </div>
            <StoreFrame src={src} width={width} height="h-[min(68dvh,46rem)]" busy={src !== latest} />
        </div>
    );
}

/** iframe ย่อส่วนตามที่ว่าง · โหลดหน้าใหม่ไว้ข้างหลังก่อนแล้วค่อยสลับ จอจึงไม่กะพริบและอยู่ตำแหน่งเลื่อนเดิม */
function StoreFrame({ src, width, height, busy = false }: { src: string; width: number; height: string; busy?: boolean }) {
    const box = useRef<HTMLDivElement>(null);
    const current = useRef<HTMLIFrameElement>(null);
    const [available, setAvailable] = useState(0);
    const [shown, setShown] = useState<string>();

    useEffect(() => {
        if (!box.current) return;
        const observer = new ResizeObserver(([entry]) => {
            if (entry) setAvailable(entry.contentRect.width);
        });
        observer.observe(box.current);
        return () => observer.disconnect();
    }, []);

    const scale = Math.min(1, available / width) || 1;
    const frames = shown && shown !== src ? [shown, src] : [src];
    const loading = busy || shown !== src;
    // contain = ความกว้างของพรีวิวไม่ดันหน้าให้กว้างตาม ตอนย่อจอ/หมุนมือถือ
    return (
        <div ref={box} className="relative [contain:inline-size]" aria-busy={loading}>
            <div
                className={cn("relative mx-auto overflow-hidden rounded-2xl border border-border bg-background shadow-sm", height)}
                style={{ width: width * scale }}
            >
                {frames.map((url) => {
                    const waiting = url !== shown;
                    return (
                        <iframe
                            key={url}
                            ref={waiting ? undefined : current}
                            title={waiting ? "กำลังโหลดพรีวิว" : "พรีวิวหน้าแรก"}
                            aria-hidden={waiting || undefined}
                            tabIndex={waiting ? -1 : undefined}
                            src={url}
                            sandbox="allow-same-origin allow-scripts"
                            referrerPolicy="no-referrer"
                            onLoad={(event) => {
                                const top = current.current?.contentWindow?.scrollY ?? 0;
                                event.currentTarget.contentWindow?.scrollTo({ top, behavior: "instant" });
                                setShown(url);
                            }}
                            className={cn("absolute left-0 top-0 block origin-top-left border-0", waiting && "pointer-events-none opacity-0")}
                            style={{ width, height: `${100 / scale}%`, transform: `scale(${scale})` }}
                        />
                    );
                })}
                {loading && (
                    <p
                        role="status"
                        className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1.5 text-xs shadow-sm"
                    >
                        <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" /> กำลังอัปเดตพรีวิว
                    </p>
                )}
            </div>
        </div>
    );
}
