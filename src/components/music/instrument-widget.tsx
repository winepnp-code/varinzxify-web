"use client";

import { useState, type CSSProperties } from "react";

import { Loader } from "@/components/ui/loaders/loader";
import { Popover } from "@/components/ui/overlay";

import { InstrumentArt } from "./art/instrument-art";
import { findInstrument } from "./instruments";
import { PANEL_VIEWS, StaffWave } from "./panels/panels";
import { TrackButton, type PanelProps } from "./panels/parts";
import { findPanel } from "./panels/registry";

/**
 * ปุ่มเครื่องดนตรี 58px + แผงเพลง (หน้าตาล้วน ไม่รู้จักตัวเล่น)
 * ใช้ที่: instrument-dock.tsx (หน้าร้าน) · features/admin/music-editor.tsx (พรีวิวกดเล่นได้)
 * - ย่อ: เห็นเฉพาะภาพเครื่องดนตรี · กด → แผงตามแบบที่แอดมินเลือก (panels/registry.ts) ใน Popover ของชุด UI
 * - ปุ่ม × = ย่อแผง เพลงเล่นต่อ · "ซ่อนปุ่มเพลง" = หยุดเพลงและเอาปุ่มออก (onHide)
 * - แอนิเมชัน (ชิ้นส่วนเครื่องดนตรี + บรรทัดห้าเส้น + โน้ตลอย) อ่าน data-playing บนกล่องแม่ .vz-music → music.css
 *   แผงอยู่ใน portal (นอกกล่องแม่) → ห่อด้วย .vz-music ของตัวเอง ส่ง data-playing/data-still/สี ต่อให้
 */
export function InstrumentWidget({
    instrument,
    title,
    panel,
    notes,
    side,
    still = false,
    look,
    open: openProp,
    onOpenChange,
    onHide,
    ...rest
}: Omit<PanelProps, "onHide"> & {
    /** แบบแผง (setting music.panel) */
    panel: string;
    /** แสดงโน้ต ♪ ♫ ลอยตอนเล่น */
    notes: boolean;
    /** ปุ่มอยู่มุมไหน → แผงชิดด้านเดียวกัน */
    side: "left" | "right";
    /** หยุดแอนิเมชัน (แท็บถูกซ่อน / แอดมินปิดการเคลื่อนไหว) */
    still?: boolean;
    /** สี CSS variable จาก musicColors() (ใช้กับแผงใน portal) */
    look?: CSSProperties;
    /** คุมการเปิดแผงจากข้างนอก (พรีวิวหลังบ้าน) */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    onHide?: () => void;
}) {
    const [openState, setOpenState] = useState(false);
    const open = openProp ?? openState;
    const setOpen = (v: boolean) => {
        setOpenState(v);
        onOpenChange?.(v);
    };
    const info = findInstrument(instrument);
    const def = findPanel(panel);
    const View = PANEL_VIEWS[def.key] ?? PANEL_VIEWS.minimal!;
    const { status } = rest;

    return (
        <Popover
            open={open}
            onOpenChange={setOpen}
            side="top"
            align={side === "right" ? "end" : "start"}
            label="กล่องเพลงประจำร้าน"
            className={def.width}
            trigger={
                <button
                    type="button"
                    aria-label={open ? "ย่อกล่องเพลง" : `เปิดกล่องเพลง: ${title}`}
                    className="vz-instr-btn group relative grid size-[58px] place-items-center transition active:scale-95"
                >
                    {/* บรรทัดห้าเส้นพลิ้วด้านหลัง (ขึ้นเฉพาะตอนเล่น) */}
                    <span
                        className="pointer-events-none absolute inset-0 overflow-hidden"
                        aria-hidden="true"
                    >
                        <StaffWave className="absolute inset-x-0 top-1/2 h-7 w-full -translate-y-1/2" />
                    </span>
                    <span className="vz-instr-art relative">
                        <InstrumentArt k={info.key} size={54} />
                    </span>
                    {notes && (
                        <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                            <span className="vz-instr-note">♪</span>
                            <span className="vz-instr-note">♫</span>
                            <span className="vz-instr-note">♩</span>
                            <span className="vz-instr-note">♬</span>
                        </span>
                    )}
                    {status === "loading" && (
                        <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-card shadow ring-1 ring-border">
                            <Loader size="sm" inline label="กำลังโหลดเพลง" />
                        </span>
                    )}
                    {status === "error" && (
                        <span
                            className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-destructive ring-2 ring-card"
                            aria-hidden="true"
                        />
                    )}
                </button>
            }
        >
            <div className="vz-music vz-panel" data-playing={status === "playing"} data-still={still} style={look}>
                <View
                    {...rest}
                    instrument={info.key}
                    title={title}
                    onHide={
                        onHide &&
                        (() => {
                            setOpen(false);
                            onHide();
                        })
                    }
                />
                {/* แผงแบบน่ารักมีปุ่มเปลี่ยนเพลงในตัวแล้ว · แบบอื่นวางไว้ใต้แผง */}
                {rest.onSkip && def.key !== "cute" && (
                    <div className="mt-1 flex justify-center gap-4 border-t border-border pt-1">
                        <TrackButton step={-1} onSkip={rest.onSkip} />
                        <TrackButton step={1} onSkip={rest.onSkip} />
                    </div>
                )}
            </div>
        </Popover>
    );
}
