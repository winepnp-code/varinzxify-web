"use client";

import { Music2, Pause, Play, RotateCcw, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { InstrumentArt } from "../art/instrument-art";
import {
    CloseButton,
    HideButton,
    isActive,
    ProgressRow,
    RoundPlay,
    StatusText,
    TrackButton,
    useProgress,
    VolumeRow,
    type PanelProps,
} from "./parts";

/**
 * แผงเพลงแต่ละแบบ (เปิดจากปุ่มเครื่องดนตรี) ← ทะเบียน panels/registry.ts · แอดมินเลือกที่ setting music.panel
 * หน้าตาอิงภาพอ้างอิงของเจ้าของ (ไม่มีโลโก้แบรนด์ใดๆ) · ใช้สี token ธีม → โหมดสว่าง/มืดได้ทั้งหมด
 * ทุกแบบมี: ชื่อเพลง สถานะ ปุ่มเล่น/พัก ระดับเสียง ปุ่ม × (ย่อ เพลงเล่นต่อ) และ "ซ่อนปุ่มเพลง"
 */

/** ช่องภาพเครื่องดนตรีขนาดใหญ่ในแผง (ขยับตาม data-playing ของ .vz-panel) */
function ArtBox({ k, size, className }: { k: string; size: number; className?: string }) {
    return (
        <span
            className={cn("vz-instr-tile relative grid place-items-center overflow-hidden", className)}
            aria-hidden="true"
        >
            <StaffWave className="absolute inset-x-0 top-1/2 h-2/5 w-full -translate-y-1/2" />
            <span className="vz-instr-art relative">
                <InstrumentArt k={k} size={size} />
            </span>
        </span>
    );
}

/** บรรทัดห้าเส้นพลิ้วด้านหลังภาพ (ภาพเมโลดี้) */
export function StaffWave({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 120 40" preserveAspectRatio="none" className={cn("vz-staff", className)} aria-hidden="true">
            {[0, 4, 8, 12, 16].map((d) => (
                <path key={d} d={`M0 ${12 + d}C20 ${4 + d} 40 ${22 + d} 60 ${12 + d}S100 ${4 + d} 120 ${12 + d}`} />
            ))}
        </svg>
    );
}

/** มินิมอล (แบบเดิม v3): แถวชื่อเพลง + ปุ่มเล่นยาว + แถบเสียง */
function MinimalPanel(p: PanelProps) {
    const on = isActive(p.status);
    return (
        <>
            <div className="flex items-center gap-3">
                <ArtBox k={p.instrument} size={38} className="size-11 shrink-0 rounded-xl" />
                <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm font-semibold" title={p.title}>
                        {p.title}
                    </strong>
                    <StatusText status={p.status} />
                </span>
                <CloseButton />
            </div>
            <ProgressRow media={p.media} status={p.status} onSeek={p.onSeek} className="mt-3" />
            <Button type="button" className="mt-3 w-full rounded-xl" onClick={p.onToggle} aria-pressed={on}>
                {on ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
                {on ? "พักเพลง" : p.status === "error" ? "ลองเล่นอีกครั้ง" : "เล่นเพลง"}
            </Button>
            <VolumeRow volume={p.volume} onVolume={p.onVolume} locked={p.volumeLocked} className="mt-3" />
            <HideButton onHide={p.onHide} />
        </>
    );
}

/** โพลารอยด์: กรอบรูปขาวหนา ภาพใหญ่ ชื่อเพลงใต้ภาพแบบเขียนมือ */
function PolaroidPanel(p: PanelProps) {
    return (
        <>
            <div className="vz-polaroid rounded-md p-2.5 pb-3">
                <div className="relative">
                    <ArtBox k={p.instrument} size={120} className="aspect-square w-full rounded-sm" />
                    <CloseButton className="absolute right-1.5 top-1.5 bg-card/80 backdrop-blur" />
                </div>
                <strong className="mt-2.5 block truncate text-center font-serif text-base italic" title={p.title}>
                    {p.title}
                </strong>
                <StatusText status={p.status} className="text-center" />
                <ProgressRow media={p.media} status={p.status} onSeek={p.onSeek} className="mt-2" />
                <div className="mt-2 flex justify-center">
                    <RoundPlay status={p.status} onToggle={p.onToggle} />
                </div>
            </div>
            <VolumeRow volume={p.volume} onVolume={p.onVolume} locked={p.volumeLocked} className="mt-3 px-1" />
            <HideButton onHide={p.onHide} />
        </>
    );
}

/** ปุ่มย้อน/ข้าม 10 วินาที (เฉพาะไฟล์เสียง) */
function SkipButton({ dir, media, onSeek }: { dir: -1 | 1; media: PanelProps["media"]; onSeek: PanelProps["onSeek"] }) {
    const Icon = dir < 0 ? RotateCcw : RotateCw;
    return (
        <button
            type="button"
            aria-label={dir < 0 ? "ย้อน 10 วินาที" : "ข้าม 10 วินาที"}
            onClick={() => {
                const a = media?.();
                if (a) onSeek(a.currentTime + dir * 10);
            }}
            className="grid size-10 place-items-center rounded-full text-foreground/80 transition hover:bg-foreground/10"
        >
            <Icon className="size-5" aria-hidden="true" />
        </button>
    );
}

/** เครื่องเล่นพกพา: การ์ดมุมโค้งแบบหน้าจอเล่นเพลงในมือถือ */
function PocketPanel(p: PanelProps) {
    return (
        <div className="vz-pocket -m-1 rounded-[1.6rem] p-3.5">
            <div className="relative">
                <ArtBox k={p.instrument} size={128} className="aspect-square w-full rounded-2xl" />
                <CloseButton className="absolute right-2 top-2 bg-card/80 backdrop-blur" />
            </div>
            <div className="mt-3 min-w-0">
                <span className="block text-[11px] text-muted-foreground">เพลงประจำร้าน</span>
                <strong className="block truncate text-sm font-semibold" title={p.title}>
                    {p.title}
                </strong>
            </div>
            <ProgressRow media={p.media} status={p.status} onSeek={p.onSeek} remain className="mt-2" />
            <div className="mt-1.5 flex items-center justify-center gap-4">
                {p.media && <SkipButton dir={-1} media={p.media} onSeek={p.onSeek} />}
                <RoundPlay status={p.status} onToggle={p.onToggle} size="lg" />
                {p.media && <SkipButton dir={1} media={p.media} onSeek={p.onSeek} />}
            </div>
            <StatusText status={p.status} className="mt-1 text-center" />
            <VolumeRow volume={p.volume} onVolume={p.onVolume} locked={p.volumeLocked} className="mt-2" />
            <HideButton onHide={p.onHide} />
        </div>
    );
}

/** ซองแผ่นเสียง: ภาพเครื่องดนตรีบนซอง + แผ่นเลื่อนออกมาหมุนตอนเล่น */
function SleevePanel(p: PanelProps) {
    return (
        <>
            <div className="flex items-start gap-3">
                <div className="relative h-24 w-[8.5rem] shrink-0">
                    <span
                        className="vz-sleeve-disc absolute left-6 top-1 size-[5.5rem] rounded-full"
                        aria-hidden="true"
                    />
                    <ArtBox k={p.instrument} size={78} className="vz-sleeve absolute left-0 top-0 size-24 rounded-md" />
                </div>
                <div className="min-w-0 flex-1 pt-1">
                    <strong className="line-clamp-2 text-sm font-semibold leading-snug" title={p.title}>
                        {p.title}
                    </strong>
                    <StatusText status={p.status} />
                </div>
                <CloseButton className="-mr-1 -mt-1" />
            </div>
            <ProgressRow media={p.media} status={p.status} onSeek={p.onSeek} className="mt-3" />
            <div className="mt-2 flex items-center gap-3">
                <RoundPlay status={p.status} onToggle={p.onToggle} />
                <VolumeRow volume={p.volume} onVolume={p.onVolume} locked={p.volumeLocked} className="flex-1" />
            </div>
            <HideButton onHide={p.onHide} />
        </>
    );
}

/** การ์ดคลื่นเสียง: ภาพ ชื่อเพลง แถบเวลา ปุ่มเล่น และแท่งคลื่นเสียงเต้นตอนเล่น */
function WavePanel(p: PanelProps) {
    const { current, duration } = useProgress(p.media, p.status);
    const done = duration ? current / duration : 0;
    // ความสูงแท่ง (คงที่ ดูเหมือนรหัสเพลง) · แท่งที่เล่นผ่านแล้วสีเข้ม
    const bars = [3, 6, 4, 8, 5, 9, 4, 7, 10, 6, 3, 8, 5, 9, 7, 4, 10, 6, 8, 5, 3, 7, 9, 4];
    return (
        <>
            <div className="relative">
                <ArtBox k={p.instrument} size={104} className="aspect-[16/10] w-full rounded-xl" />
                <CloseButton className="absolute right-1.5 top-1.5 bg-card/80 backdrop-blur" />
            </div>
            <div className="mt-2.5 flex items-center gap-2">
                <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm font-semibold" title={p.title}>
                        {p.title}
                    </strong>
                    <StatusText status={p.status} />
                </span>
                <RoundPlay status={p.status} onToggle={p.onToggle} />
            </div>
            <ProgressRow media={p.media} status={p.status} onSeek={p.onSeek} className="mt-2" />
            <div className="vz-wave mt-2 flex h-6 items-center gap-[3px]" aria-hidden="true">
                <span className="mr-1 grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-background">
                    <Music2 className="size-3.5" />
                </span>
                {bars.map((h, i) => (
                    <i
                        key={i}
                        style={{ height: `${h * 2.2}px`, ["--i" as string]: i % 6 }}
                        className={cn(p.media && i / bars.length < done && "vz-wave-done")}
                    />
                ))}
            </div>
            <VolumeRow volume={p.volume} onVolume={p.onVolume} locked={p.volumeLocked} className="mt-2" />
            <HideButton onHide={p.onHide} />
        </>
    );
}

/** น่ารัก: ตัวการ์ตูนใหญ่บนก้อนเมฆ + ปุ่มก่อนหน้า/เล่น/ถัดไป (คู่กับจิ้งจอกใส่หูฟัง) */
function CutePanel(p: PanelProps) {
    return (
        <div className="vz-cute relative -m-1 overflow-hidden rounded-[1.6rem] p-4 text-center">
            <CloseButton className="absolute right-1.5 top-1.5" />
            <span className="relative mx-auto block w-36" aria-hidden="true">
                <span className="vz-instr-art relative z-10">
                    <InstrumentArt k={p.instrument} size={112} />
                </span>
                <svg viewBox="0 0 144 36" className="vz-cute-cloud -mt-6 block w-full">
                    <path d="M18 34a14 14 0 0 1 2-28 20 20 0 0 1 32 2 24 24 0 0 1 40 0 20 20 0 0 1 32-2 14 14 0 0 1 2 28Z" />
                </svg>
            </span>
            <strong className="mt-2 block truncate text-sm font-semibold" title={p.title}>
                {p.title}
            </strong>
            <StatusText status={p.status} />
            <ProgressRow
                media={p.media}
                status={p.status}
                onSeek={p.onSeek}
                className={cn("mt-2", !p.media && "justify-center")}
            />
            <div className="mt-1 flex items-center justify-center gap-3">
                <TrackButton step={-1} onSkip={p.onSkip} />
                <RoundPlay status={p.status} onToggle={p.onToggle} size="lg" />
                <TrackButton step={1} onSkip={p.onSkip} />
            </div>
            <VolumeRow volume={p.volume} onVolume={p.onVolume} locked={p.volumeLocked} className="mt-3 text-left" />
            <HideButton onHide={p.onHide} />
        </div>
    );
}

export const PANEL_VIEWS: Record<string, (p: PanelProps) => React.ReactElement> = {
    minimal: MinimalPanel,
    polaroid: PolaroidPanel,
    pocket: PocketPanel,
    sleeve: SleevePanel,
    wave: WavePanel,
    cute: CutePanel,
};
