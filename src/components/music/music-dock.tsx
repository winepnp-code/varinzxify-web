"use client";

import type { MusicSettings } from "@api/modules/settings/types/settings.type";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { preconnect } from "react-dom";

import { useUi } from "@/components/ui/ui-provider";
import { musicColors, musicCover, musicOnPage } from "@/lib/music-look";
import { cn } from "@/lib/utils";
import { activePlaylist } from "@/lib/validators/music";

import { findSkin } from "./skins/registry";
import { PAUSED_KEY, useYoutubeMusic } from "./use-youtube";
import { VideoPopup } from "./video-popup";

// แบบเครื่องดนตรี (แหล่ง file) แยก chunk → ร้านที่ใช้ YouTube ไม่ต้องโหลด
const InstrumentDock = dynamic(() => import("./instrument-dock"));

/**
 * กล่องเพลงประจำร้าน (หน้าร้านเท่านั้น) ← mount ใน app/(main)/layout.tsx · ค่าตั้ง setting "music" (/admin/settings/music)
 *
 * ทำให้เว็บเร็ว:
 *   1. ตอนเปิดหน้าไม่แสดงอะไร และไม่โหลด YouTube
 *   2. หน้าโหลดเสร็จ + เครื่องว่าง (~1–1.5 วิ) → ปุ่มเพลงค่อยๆ ขึ้น + ตัวโหลดเล็ก → โหลด YouTube แล้วเล่น
 *      (ปิด "เล่นเอง" หรือลูกค้าเคยกดหยุด = ไม่โหลด YouTube จนกว่าจะกดปุ่ม)
 *   3. โหลดโค้ดเฉพาะแบบกล่องที่ร้านเลือก (skins/registry.ts)
 * พื้นที่จอ: ปุ่มเล็ก 40–56px · วิดีโอเด้งขึ้นเฉพาะตอนเล่น (video-popup.tsx) · ปิดวิดีโอ = หยุดเพลง
 * แหล่ง "file" (ลิงก์ไฟล์เสียง) → ส่งต่อให้ instrument-dock.tsx (ปุ่มเครื่องดนตรี ลูกค้ากดเล่นเอง ไม่มีวิดีโอ)
 * หน้าที่แสดง (config.pages) → ไม่ตรง = ซ่อนปุ่มและพักเพลง แต่ตัวเล่นยังอยู่ (กลับมาหน้าที่เปิดเพลงไม่ต้องโหลดใหม่)
 */

// true เมื่อรันในเบราว์เซอร์ (เลือกเพลงตามวันที่ของเครื่องลูกค้า ไม่ใช่เวลาเซิร์ฟเวอร์)
const noop = () => () => {};
const useIsClient = () =>
    useSyncExternalStore(
        noop,
        () => true,
        () => false,
    );

// แท็บถูกซ่อนอยู่ไหม → หยุดแอนิเมชันประหยัดแบต
const subscribeVisibility = (cb: () => void) => {
    document.addEventListener("visibilitychange", cb);
    return () => document.removeEventListener("visibilitychange", cb);
};
const useTabHidden = () =>
    useSyncExternalStore(
        subscribeVisibility,
        () => document.hidden,
        () => false,
    );

/** รอหน้าโหลดเสร็จ + เครื่องว่าง แล้วค่อยเรียก cb (ไม่แย่งเวลาโหลดเนื้อหาหลัก) */
function whenPageIdle(cb: () => void) {
    let timer = 0;
    let idle = 0;
    const later = () => {
        timer = window.setTimeout(() => {
            idle = window.requestIdleCallback
                ? window.requestIdleCallback(cb, { timeout: 800 })
                : window.setTimeout(cb, 300);
        }, 700);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
        window.removeEventListener("load", later);
        window.clearTimeout(timer);
        if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
        window.clearTimeout(idle);
    };
}

export default function MusicDock({
    config,
    besideEffects = false,
    homePath = "/",
}: {
    config: MusicSettings;
    /** หน้าแรกของร้าน (lib/channels.ts homeChannel) ใช้กับ config.pages = "home" */
    homePath?: string;
    /** มีปุ่มเลือกเอฟเฟค (festive-effects.tsx) อยู่มุมซ้ายล่าง → วางกล่องเพลงถัดไปทางขวา ไม่ทับกัน */
    besideEffects?: boolean;
}) {
    const client = useIsClient();
    const tabHidden = useTabHidden();
    const ui = useUi();
    const skin = findSkin(config.style);
    const pathname = usePathname();
    const onPage = musicOnPage(config.pages, pathname, homePath);
    // แหล่ง file / melody ใช้ปุ่มเครื่องดนตรี (instrument-dock.tsx) · youtube ใช้แบบกล่องเดิม
    const fileMode = config.source === "file" || config.source === "melody";

    // คิวเพลงวันนี้: ช่วงเทศกาลใช้ชุดเทศกาล (lib/validators/music.ts) · เปิดสุ่ม = สลับลำดับครั้งเดียวตอนเปิดเว็บ
    const queue = useMemo(() => {
        if (!client || fileMode) return [];
        // แถวเก่า/ข้อมูลไม่ครบ → ถือว่าไม่มีเพลง (กันหน้าเว็บพัง)
        const list = [
            ...activePlaylist({ playlist: config.playlist ?? [], festive: config.festive ?? [] }, new Date()),
        ];
        if (config.shuffle) {
            for (let i = list.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [list[i], list[j]] = [list[j]!, list[i]!];
            }
        }
        return list;
    }, [client, config, fileMode]);

    const boxRef = useRef<HTMLDivElement>(null);
    const hostRef = useRef<HTMLDivElement>(null);
    const music = useYoutubeMusic({
        queue,
        loop: config.loop,
        defaultVolume: config.default_volume,
        hostRef,
        boxRef,
    });
    const [shown, setShown] = useState(false);

    // ขั้น 2: หน้าโหลดเสร็จ + ว่าง → แสดงปุ่ม (แบบเครื่องดนตรีก็รอเหมือนกัน ไม่แย่งเวลาโหลดหน้า)
    useEffect(() => {
        if (!client || (!fileMode && queue.length === 0)) return;
        return whenPageIdle(() => setShown(true));
    }, [client, queue.length, fileMode]);

    // ไปหน้าที่ไม่เปิดเพลง → พักเพลง YouTube
    useEffect(() => {
        if (!onPage && !fileMode) music.pause();
    }, [onPage]);

    // ปุ่มขึ้นแล้ว → เล่นเอง (ถ้าเปิดไว้ และลูกค้าไม่เคยกดหยุด)
    useEffect(() => {
        if (shown && onPage && !fileMode && config.autoplay !== false && localStorage.getItem(PAUSED_KEY) !== "1")
            music.start("auto");
        // start() ทำงานครั้งเดียว (กันซ้ำใน use-youtube.ts) → ผูกกับ shown อย่างเดียว
    }, [shown]);

    // ตำแหน่ง: หลบปุ่มติดต่อ (ขวาล่าง, floating-contact.tsx) ปุ่มเอฟเฟค (ซ้ายล่าง, festive-effects.tsx) และแถบเมนูล่างบนมือถือ
    const right = config.position === "bottom-right";
    const place = right
        ? "bottom-[10.25rem] right-4 items-end lg:bottom-[5.75rem]"
        : cn("bottom-24 items-start lg:bottom-6", besideEffects ? "left-[4.25rem]" : "left-4");

    if (!client || !shown) return null;
    if (fileMode)
        return (
            <InstrumentDock
                config={config}
                onPage={onPage}
                still={tabHidden || ui.motion === "off"}
                className={cn("vz-music animate-in fade-in zoom-in-95 fixed z-40 flex flex-col duration-300", place)}
            />
        );
    if (queue.length === 0) return null;
    // เตรียมเชื่อมต่อ YouTube ล่วงหน้า (เฉพาะเมื่อกล่องเพลงขึ้นแล้ว)
    preconnect("https://www.youtube-nocookie.com");
    preconnect("https://www.youtube.com");

    const track = music.track;
    const title = track?.title || "เพลงประจำร้าน";
    const active = music.playing || music.waiting;
    const Skin = skin.Component;

    return (
        <div
            ref={boxRef}
            role="region"
            aria-label="กล่องเพลงประจำร้าน"
            data-playing={active}
            data-still={tabHidden || ui.motion === "off"}
            style={musicColors(config)}
            className={cn(
                "vz-music animate-in fade-in zoom-in-95 fixed z-40 flex flex-col gap-2 duration-300",
                place,
                !onPage && "hidden",
            )}
        >
            <VideoPopup
                open={skin.alwaysVideo || active}
                hostRef={hostRef}
                title={title}
                waiting={music.waiting}
                hasMany={music.hasMany}
                volume={music.volume}
                closable={!skin.alwaysVideo}
                onSkip={music.skip}
                onVolume={music.changeVolume}
                onClose={music.pause}
            />
            <Skin
                playing={active}
                waiting={music.waiting}
                loading={music.status === "loading"}
                failed={music.status === "error"}
                title={title}
                cover={musicCover(config, track?.video_id)}
                onToggle={music.toggle}
            />
        </div>
    );
}
