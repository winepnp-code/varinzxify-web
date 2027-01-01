"use client";

import { useSitePath } from "@/lib/use-site-path";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import { onTourChange, pathOf, readTour, type Tour, writeTour } from "./tour-store";

type Box = { top: number; left: number; width: number; height: number };
const PAD = 6; // ระยะกรอบไฮไลต์รอบปุ่ม
const WAIT_MS = 4000; // รอปุ่มโผล่ (หน้าโหลดช้า) ก่อนบอกว่าหาไม่เจอ

/**
 * ชั้น "พาไปดู": ไฮไลต์ปุ่มจริงบนหน้า (หาโดย data-guide="...") + กล่องคำอธิบาย ถัดไป/ก่อนหน้า
 * ติดตั้งครั้งเดียวที่ app/providers.tsx · เริ่มทัวร์จาก tour-button.tsx · สไตล์ guide-tour.css
 * ไม่บังการคลิก: ผู้ใช้กดปุ่มที่ไฮไลต์ได้จริง
 */
export default function GuideTour() {
    const pathname = useSitePath();
    const router = useRouter();
    const [tour, setTour] = useState<Tour | null>(null);
    const [box, setBox] = useState<Box | null>(null);
    const [missing, setMissing] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);

    // อ่านทัวร์ตอนเปิดหน้า และเมื่อมีปุ่มพาไปดูถูกกด
    useEffect(() => {
        const sync = () => setTour(readTour());
        sync();
        return onTourChange(sync);
    }, []);

    const step = tour?.steps[tour.index];
    // ขั้นนี้อยู่คนละหน้า = ยังไม่แสดง (รอเปลี่ยนหน้าก่อน)
    const onPage = !!step && (!step.href || pathOf(step.href) === pathOf(pathname ?? "/"));

    const close = useCallback(() => writeTour(null), []);
    const go = useCallback(
        (delta: number) => {
            if (!tour) return;
            const index = tour.index + delta;
            const next = tour.steps[index];
            if (!next) return close();
            writeTour({ ...tour, index });
            if (next.href && pathOf(next.href) !== pathOf(window.location.pathname)) router.push(next.href);
        },
        [tour, close, router],
    );

    // หาปุ่มเป้าหมายแล้วตามตำแหน่ง (เลื่อนจอ/ย่อขยาย)
    useEffect(() => {
        setBox(null);
        setMissing(false);
        if (!onPage || !step?.target) return;
        const selector = `[data-guide="${CSS.escape(step.target)}"]`;
        let el: Element | null = null;
        let frame = 0;
        const started = Date.now();

        const measure = () => {
            if (!el || !el.isConnected) return;
            const r = el.getBoundingClientRect();
            setBox({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
        };
        const onMove = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(measure);
        };
        const find = window.setInterval(() => {
            // เลือกตัวที่มองเห็นได้ (บางปุ่มมีทั้งแบบจอคอมและมือถือ)
            el = [...document.querySelectorAll(selector)].find((e) => e.getClientRects().length > 0) ?? null;
            if (el) {
                window.clearInterval(find);
                el.scrollIntoView({ block: "center", behavior: "smooth" });
                measure();
                // ตามตำแหน่งระหว่างเลื่อนแบบ smooth
                window.setTimeout(measure, 400);
            } else if (Date.now() - started > WAIT_MS) {
                window.clearInterval(find);
                setMissing(true);
            }
        }, 150);
        window.addEventListener("scroll", onMove, true);
        window.addEventListener("resize", onMove);
        return () => {
            window.clearInterval(find);
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onMove, true);
            window.removeEventListener("resize", onMove);
        };
    }, [onPage, step?.target, pathname, tour?.index]);

    // Esc = ปิด · ←/→ = ก่อนหน้า/ถัดไป
    useEffect(() => {
        if (!onPage) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
            if (e.key === "ArrowRight" && e.altKey) go(1);
            if (e.key === "ArrowLeft" && e.altKey) go(-1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onPage, close, go]);

    // วางกล่องคำอธิบายใต้ปุ่ม ถ้าที่ไม่พอวางด้านบน · ไม่มีเป้า = กลางล่างจอ
    const [cardPos, setCardPos] = useState<{ top: number; left: number } | null>(null);
    useLayoutEffect(() => {
        const card = cardRef.current;
        if (!card || !box) return setCardPos(null);
        const w = card.offsetWidth;
        const h = card.offsetHeight;
        const below = box.top + box.height + 12;
        const top = below + h < window.innerHeight - 8 ? below : Math.max(8, box.top - h - 12);
        const left = Math.min(Math.max(8, box.left + box.width / 2 - w / 2), window.innerWidth - w - 8);
        setCardPos({ top, left });
    }, [box]);

    if (!tour || !step || !onPage) return null;
    const last = tour.index === tour.steps.length - 1;

    return (
        <div className="vz-tour" aria-live="polite">
            {box && (
                <div
                    className="vz-tour-ring"
                    style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
                    aria-hidden="true"
                />
            )}
            <div
                ref={cardRef}
                role="dialog"
                aria-label={`พาไปดู: ${tour.title}`}
                className="vz-tour-card"
                data-floating={cardPos ? undefined : "dock"}
                style={cardPos ?? undefined}
            >
                <div className="mb-1 flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-primary">
                        {tour.title} · ขั้นที่ {tour.index + 1}/{tour.steps.length}
                    </p>
                    <button type="button" onClick={close} aria-label="ปิดการพาไปดู" className="vz-tour-close">
                        <X className="size-4" aria-hidden="true" />
                    </button>
                </div>
                <p className="text-sm">{step.text}</p>
                {missing && (
                    <p className="mt-2 rounded-lg bg-warning/10 px-2 py-1 text-xs text-muted-foreground">
                        ไม่เจอปุ่มนี้ในหน้า อาจเพราะบัญชีไม่มีสิทธิ์ ระบบนี้ปิดอยู่ หรือยังไม่มีข้อมูล
                    </p>
                )}
                <div className="mt-3 flex items-center justify-end gap-2">
                    {tour.index > 0 && (
                        <Button size="sm" variant="ghost" className="h-8 px-3" onClick={() => go(-1)}>
                            <ChevronLeft aria-hidden="true" /> ก่อนหน้า
                        </Button>
                    )}
                    <Button size="sm" className="h-8 px-3" onClick={() => go(1)} autoFocus>
                        {last ? "เสร็จแล้ว" : "ถัดไป"} {!last && <ChevronRight aria-hidden="true" />}
                    </Button>
                </div>
            </div>
        </div>
    );
}
