"use client";

import {
    Check,
    House,
    LayoutGrid,
    PanelBottom,
    PanelLeft,
    RotateCcw,
    Share2,
    ShoppingCart,
    Sparkles,
    SquareStack,
    Star,
    UserRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loaders/loader";
import { LOADERS } from "@/components/ui/loaders/registry";
import { confirm, Modal, Popover, Sheet, Tip, toast } from "@/components/ui/overlay";
import { toasterPreview } from "@/components/ui/overlay/toast-store";
import { UiProvider } from "@/components/ui/ui-provider";
import { DEFAULT_UI, normalizeUi, type UiSettings } from "@/lib/ui-settings";
import { cn } from "@/lib/utils";
import ComponentMotionPreview from "./component-motion-preview";

/**
 * หน้าตั้งค่า "หน้าตา & การเคลื่อนไหว" ในหลังบ้าน (/admin/settings/ui)
 * - เปิดจาก: app/admin/settings/[key]/page.tsx (key = "ui")
 * - บันทึกผ่าน: saveSetting("ui", ...) → API PUT /admin/settings/ui → layout.tsx อ่านไปใช้ทั้งเว็บ
 * - พรีวิวสดก่อนบันทึก: ตัวโหลด/ตำแหน่ง toast/ความเร็ว/เบลอ เปลี่ยนให้เห็นทันทีบนหน้านี้
 */

const MOTION = [
    { key: "full", label: "เต็มที่", hint: "เด้งสนุก มีชีวิตชีวา" },
    { key: "calm", label: "นุ่มนวล", hint: "ช้าลง เรียบหรู" },
    { key: "off", label: "ปิด", hint: "เปิด/ปิดทันที เหมาะกับเครื่องช้า" },
] as const;

const POSITIONS = [
    { key: "top", label: "บนกลาง" },
    { key: "top-right", label: "บนขวา" },
    { key: "bottom", label: "ล่างกลาง" },
    { key: "bottom-right", label: "ล่างขวา" },
] as const;

const TAB_BARS = [
    { key: "classic", label: "คลาสสิก", hint: "แถบเรียบแบบเดิม ไอคอน + ชื่อทุกเมนู" },
    { key: "matte", label: "Matte", hint: "พื้นทึบ วงกลมลอยตรงเมนูที่เปิด" },
    { key: "glass", label: "Glass", hint: "กระจกโปร่งเบลอฉากหลัง ไล่แสงสีธีม" },
] as const;

/** พรีวิวแถบเมนูล่างตัวเล็ก (ไม่กดได้) ใช้คลาสเดียวกับของจริง .vz-tabbar ใน styles/globals.css */
function TabBarPreview({ style }: { style: UiSettings["tab_bar"] }) {
    const icons = [House, LayoutGrid, ShoppingCart, Star, UserRound];
    const active = 1;
    const floating = style !== "classic";
    return (
        <div
            aria-hidden="true"
            className="rounded-md bg-linear-to-br from-primary/35 via-accent to-secondary px-2 pt-8 pb-2"
        >
            <div
                data-notch={floating ? "true" : "false"}
                style={{ "--tab-x": `${((active + 0.5) / icons.length) * 100}%` } as CSSProperties}
                className={cn(
                    "relative",
                    floating ? "vz-tabbar" : "rounded-[1.75rem] border border-border bg-card/95",
                    style === "glass" && "vz-tabbar-glass",
                )}
            >
                {floating && <div className="vz-tabbar-bg" />}
                {floating && <span className="vz-tabbar-rim" />}
                {floating && (
                    <span className="vz-tabbar-bubble">
                        <LayoutGrid className="size-6" />
                    </span>
                )}
                <ul className="relative grid h-14 grid-cols-5">
                    {icons.map((Icon, i) => (
                        <li
                            key={i}
                            className={cn("grid place-items-center", i === active ? "text-primary" : "text-muted-foreground")}
                        >
                            {!(floating && i === active) && <Icon className="size-5" />}
                            {floating && i === active && (
                                <span className="self-end pb-1.5 text-[11px] font-semibold">หมวดหมู่</span>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

export default function UiEditor({ value }: { value: Partial<UiSettings> }) {
    const router = useRouter();
    const [ui, setUi] = useState<UiSettings>(() => normalizeUi(value));
    const [published, setPublished] = useState(ui);
    const [pending, start] = useTransition();
    const [modalOpen, setModalOpen] = useState(false);
    const set = <K extends keyof UiSettings>(k: K, v: UiSettings[K]) => setUi((u) => ({ ...u, [k]: v }));
    const dirty = JSON.stringify(ui) !== JSON.stringify(published);

    // พรีวิวสด: ตั้งค่าชั่วคราวบน <html> และ Toaster ระหว่างอยู่หน้านี้ ออกจากหน้า = คืนค่าเดิม
    useEffect(() => {
        const html = document.documentElement;
        const before = { motion: html.dataset.motion, blur: html.dataset.blur };
        html.dataset.motion = ui.motion;
        html.dataset.blur = ui.overlay_blur ? "on" : "off";
        toasterPreview.set({ toast_position: ui.toast_position, toast_duration: ui.toast_duration });
        return () => {
            if (before.motion) html.dataset.motion = before.motion;
            if (before.blur) html.dataset.blur = before.blur;
            toasterPreview.set(null);
        };
    }, [ui.motion, ui.overlay_blur, ui.toast_position, ui.toast_duration]);

    const save = () =>
        start(async () => {
            if (toast.result(await saveSetting("ui", ui), "บันทึกหน้าตา & การเคลื่อนไหวแล้ว")) {
                setPublished(ui);
                router.refresh();
            }
        });

    return (
        // ครอบด้วยค่าที่กำลังแก้ → <Loader /> ในหน้านี้ใช้แบบที่เลือกอยู่ทันที
        <UiProvider value={ui}>
            <div className="flex flex-col gap-6">
                <ComponentMotionPreview ui={ui} onChange={set} />
                {/* ---------- 1. ตัวโหลด ---------- */}
                <section className="rounded-xl border bg-card p-5 sm:p-6">
                    <h2 className="text-base">ตัวโหลดหลักของเว็บ</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        ใช้ทั้งหน้าร้านและหลังบ้าน (ปุ่ม, หน้ารอโหลด) · สีเปลี่ยนตามธีมอัตโนมัติ · แบบที่ใส่ในปุ่มไม่ได้ ปุ่มจะใช้
                        &quot;ส่วนโค้งคู่หมุน&quot; แทน
                    </p>
                    <div
                        role="radiogroup"
                        aria-label="เลือกตัวโหลด"
                        className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5"
                    >
                        {LOADERS.map((l) => {
                            const active = ui.loader === l.key;
                            return (
                                <button
                                    key={l.key}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => set("loader", l.key)}
                                    className={cn(
                                        "group relative flex flex-col items-center gap-3 rounded-lg border bg-background p-4 pt-6 text-center transition outline-none hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                                        active && "border-primary bg-secondary/40 ring-2 ring-primary/30",
                                    )}
                                >
                                    {active ? (
                                        <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground [&_svg]:size-3">
                                            <Check aria-hidden="true" />
                                        </span>
                                    ) : null}
                                    <span className="grid h-14 place-items-center">
                                        <Loader kind={l.key} label={l.label} />
                                    </span>
                                    <span className="text-xs font-medium">{l.label}</span>
                                    {l.progress ? (
                                        <span className="-mt-2 text-[10px] text-muted-foreground">แสดง % ได้</span>
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* ---------- 2. การเคลื่อนไหว ---------- */}
                <section className="rounded-xl border bg-card p-5 sm:p-6">
                    <h2 className="text-base">ระดับการเคลื่อนไหว</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        ลูกค้าที่ตั้ง &quot;ลดการเคลื่อนไหว&quot; ในเครื่อง จะได้แบบเรียบเสมอ
                    </p>
                    <div role="radiogroup" aria-label="ระดับการเคลื่อนไหว" className="mt-4 grid gap-3 sm:grid-cols-3">
                        {MOTION.map((m) => (
                            <OptionCard
                                key={m.key}
                                active={ui.motion === m.key}
                                onClick={() => set("motion", m.key)}
                                title={m.label}
                                hint={m.hint}
                            />
                        ))}
                    </div>
                </section>

                {/* ---------- 3. Toast ---------- */}
                <section className="rounded-xl border bg-card p-5 sm:p-6">
                    <h2 className="text-base">การแจ้งเตือนเด้ง (Toast)</h2>
                    <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_auto]">
                        <div className="flex flex-col gap-5">
                            <div
                                role="radiogroup"
                                aria-label="ตำแหน่งการแจ้งเตือน"
                                className="grid grid-cols-2 gap-3 sm:grid-cols-4"
                            >
                                {POSITIONS.map((p) => (
                                    <button
                                        key={p.key}
                                        type="button"
                                        role="radio"
                                        aria-checked={ui.toast_position === p.key}
                                        onClick={() => set("toast_position", p.key)}
                                        className={cn(
                                            "flex flex-col items-center gap-2 rounded-lg border bg-background p-3 text-xs font-medium transition outline-none hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                                            ui.toast_position === p.key &&
                                                "border-primary bg-secondary/40 ring-2 ring-primary/30",
                                        )}
                                    >
                                        <PositionIcon pos={p.key} />
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                            <label className="flex flex-col gap-2 text-sm">
                                <span className="flex justify-between font-medium">
                                    แสดงนานเท่าไร
                                    <span className="text-primary">{(ui.toast_duration / 1000).toFixed(1)} วินาที</span>
                                </span>
                                <input
                                    type="range"
                                    min={2000}
                                    max={10000}
                                    step={500}
                                    value={ui.toast_duration}
                                    onChange={(e) => set("toast_duration", Number(e.target.value))}
                                    className="accent-(--primary)"
                                />
                            </label>
                        </div>
                        <div className="flex flex-wrap content-start gap-2 lg:w-56 lg:flex-col">
                            <Button
                                variant="soft"
                                size="sm"
                                onClick={() => toast.success("บันทึกสำเร็จ", { description: "ตัวอย่างการแจ้งเตือน" })}
                            >
                                ลอง: สำเร็จ
                            </Button>
                            <Button
                                variant="soft"
                                size="sm"
                                onClick={() => toast.error("ชำระเงินไม่สำเร็จ", { description: "ตัวอย่างข้อผิดพลาด" })}
                            >
                                ลอง: ผิดพลาด
                            </Button>
                            <Button
                                variant="soft"
                                size="sm"
                                onClick={() =>
                                    toast.success("ลบสินค้าออกจากตะกร้าแล้ว", {
                                        action: { label: "เลิกทำ", onClick: () => toast.info("นำสินค้ากลับมาแล้ว") },
                                    })
                                }
                            >
                                ลอง: มีปุ่มเลิกทำ
                            </Button>
                            <Button
                                variant="soft"
                                size="sm"
                                onClick={() =>
                                    toast.promise(new Promise((r) => setTimeout(r, 2200)), {
                                        loading: "กำลังอัปโหลดสลิป…",
                                        success: "อัปโหลดสลิปแล้ว",
                                    })
                                }
                            >
                                ลอง: รอโหลดแล้วสำเร็จ
                            </Button>
                        </div>
                    </div>
                </section>

                {/* ---------- 3.5 ปุ่มลอยหน้าร้าน → components/layout/floating-dock.tsx ---------- */}
                <section className="rounded-xl border bg-card p-5 sm:p-6">
                    <h2 className="text-base">ปุ่มลอยบนหน้าร้าน (ติดต่อ · เพลง · เอฟเฟค)</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        ปุ่มเรียงแนวตั้งที่มุมล่างซ้าย/ขวา ไม่ทับกัน และอยู่เหนือแถบเมนูล่างบนมือถือ · เปิด/ปิดแต่ละปุ่มได้ที่หน้าตั้งค่าของปุ่มนั้น
                        (ติดต่อ / เพลง / เอฟเฟค)
                    </p>
                    <div className="mt-4 flex flex-col gap-3">
                        <Switch
                            checked={ui.floating_desktop !== false}
                            onChange={(v) => set("floating_desktop", v)}
                            title="แสดงบนจอคอม"
                            hint="จอกว้างตั้งแต่ 1024px ขึ้นไป (โน้ตบุ๊ก / คอมตั้งโต๊ะ / แท็บเล็ตแนวนอนบางรุ่น)"
                        />
                        <Switch
                            checked={ui.floating_mobile !== false}
                            onChange={(v) => set("floating_mobile", v)}
                            title="แสดงบนมือถือและแท็บเล็ต"
                            hint="จอแคบกว่า 1024px · ปิดถ้าอยากให้หน้าจอมือถือโล่ง (เพลงจะไม่เล่นบนอุปกรณ์ที่ซ่อนปุ่ม)"
                        />
                        <Switch
                            checked={ui.floating_hide !== false}
                            onChange={(v) => set("floating_hide", v)}
                            title="ให้ลูกค้ากดซ่อนปุ่มลอยได้"
                            hint="มีปุ่มรูปตาเล็กๆ ใต้ปุ่มลอย กดแล้วซ่อนทุกปุ่ม (จำไว้ในเครื่องลูกค้า) กดอีกครั้งเพื่อแสดงกลับ"
                        />
                    </div>
                </section>

                {/* ---------- 3.6 แถบเมนูล่างมือถือ → components/layout/mobile-bottom-nav.tsx ---------- */}
                <section className="rounded-xl border bg-card p-5 sm:p-6">
                    <h2 className="text-base">แถบเมนูล่างมือถือ</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Matte / Glass = เมนูที่เปิดอยู่ลอยขึ้นเป็นวงกลมในรอยเว้า เลื่อนตามเมื่อเปลี่ยนหน้า · ใช้สีตามธีมร้าน
                    </p>
                    <div role="radiogroup" aria-label="หน้าตาแถบเมนูล่าง" className="mt-4 grid gap-3 sm:grid-cols-3">
                        {TAB_BARS.map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                role="radio"
                                aria-checked={ui.tab_bar === t.key}
                                onClick={() => set("tab_bar", t.key)}
                                className={cn(
                                    "flex flex-col gap-3 rounded-lg border bg-background p-3 text-left text-sm transition outline-none hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                                    ui.tab_bar === t.key && "border-primary bg-secondary/40 ring-2 ring-primary/30",
                                )}
                            >
                                <TabBarPreview style={t.key} />
                                <span>
                                    <span className="block font-medium">{t.label}</span>
                                    <span className="block text-xs text-muted-foreground">{t.hint}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </section>

                {/* ---------- 4. Overlay อื่นๆ ---------- */}
                <section className="rounded-xl border bg-card p-5 sm:p-6">
                    <h2 className="text-base">กล่องลอย (Modal / Drawer / Bottom Sheet / Popover / Tooltip)</h2>
                    <div className="mt-4 flex flex-col gap-3">
                        <Switch
                            checked={ui.overlay_blur}
                            onChange={(v) => set("overlay_blur", v)}
                            title="เบลอฉากหลังแบบกระจกฝ้า"
                            hint="ปิดได้ถ้าลูกค้าใช้มือถือรุ่นเก่าแล้วรู้สึกหน่วง"
                        />
                        <Switch
                            checked={ui.route_progress}
                            onChange={(v) => set("route_progress", v)}
                            title="แถบโหลดด้านบนตอนเปลี่ยนหน้า"
                            hint="แถบสีธีมวิ่งบนสุดของจอ บอกลูกค้าว่ากำลังไปหน้าถัดไป"
                        />
                    </div>
                    <p className="mt-5 text-sm font-medium">ลองเปิดดู</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => setModalOpen(true)}>
                            <SquareStack aria-hidden="true" /> Modal
                        </Button>
                        <Sheet
                            side="left"
                            title="Drawer (ขอบข้าง)"
                            description="ใช้กับเมนูมือถือ ตัวกรองสินค้า"
                            trigger={
                                <Button variant="outline" size="sm">
                                    <PanelLeft aria-hidden="true" /> Drawer
                                </Button>
                            }
                        >
                            <DemoLines />
                        </Sheet>
                        <Sheet
                            side="bottom"
                            title="Bottom Sheet (ขอบล่าง)"
                            description="ลากขีดด้านบนลงเพื่อปิดได้"
                            trigger={
                                <Button variant="outline" size="sm">
                                    <PanelBottom aria-hidden="true" /> Bottom Sheet
                                </Button>
                            }
                        >
                            <DemoLines />
                        </Sheet>
                        <Popover
                            label="ตัวอย่าง Popover"
                            trigger={
                                <Button variant="outline" size="sm">
                                    <Sparkles aria-hidden="true" /> Popover
                                </Button>
                            }
                        >
                            <p className="font-medium">Popover ติดปุ่ม</p>
                            <p className="mt-1 text-sm text-muted-foreground">ใส่ปุ่มหรือฟอร์มเล็กๆ ข้างในได้ กด Esc เพื่อปิด</p>
                        </Popover>
                        <Tip content="Tooltip: ป้ายอธิบายสั้นๆ">
                            <Button variant="outline" size="icon" aria-label="ตัวอย่าง Tooltip: แชร์">
                                <Share2 aria-hidden="true" />
                            </Button>
                        </Tip>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                                const ok = await confirm({
                                    title: "ลบรายการนี้?",
                                    description: "ตัวอย่างกล่องยืนยันก่อนทำสิ่งที่ย้อนกลับไม่ได้",
                                    confirmText: "ลบเลย",
                                    danger: true,
                                });
                                toast(ok ? "กดยืนยันแล้ว" : "ยกเลิกแล้ว");
                            }}
                        >
                            กล่องยืนยัน
                        </Button>
                    </div>
                    <Modal
                        open={modalOpen}
                        onOpenChange={setModalOpen}
                        title="Modal กลางจอ"
                        description="ใช้กับเรื่องสำคัญที่ต้องให้ลูกค้าตัดสินใจ"
                        footer={
                            <>
                                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                                    ปิด
                                </Button>
                                <Button onClick={() => setModalOpen(false)}>ตกลง</Button>
                            </>
                        }
                    >
                        <div className="grid place-items-center py-6">
                            <Loader size="lg" />
                        </div>
                    </Modal>
                </section>

                {/* ---------- บันทึก ---------- */}
                <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-xl border bg-card/90 p-3 backdrop-blur">
                    <Button loading={pending} disabled={!dirty} onClick={save}>
                        บันทึกและใช้จริง
                    </Button>
                    <Button variant="ghost" disabled={pending} onClick={() => setUi(DEFAULT_UI)}>
                        <RotateCcw aria-hidden="true" /> ค่าเริ่มต้น
                    </Button>
                    {dirty && (
                        <Button variant="ghost" disabled={pending} onClick={() => setUi(published)}>
                            ยกเลิกการแก้ไข
                        </Button>
                    )}
                    <span role="status" className="text-xs text-muted-foreground">
                        {dirty ? "กำลังดูตัวอย่าง · ยังไม่ได้บันทึก" : "แสดงค่าที่ใช้งานอยู่"}
                    </span>
                </div>
            </div>
        </UiProvider>
    );
}

/** การ์ดตัวเลือกแบบเลือกได้อันเดียว */
function OptionCard({
    active,
    onClick,
    title,
    hint,
}: {
    active: boolean;
    onClick: () => void;
    title: string;
    hint: string;
}) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={active}
            onClick={onClick}
            className={cn(
                "flex flex-col items-start gap-1 rounded-lg border bg-background p-4 text-left transition outline-none hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                active && "border-primary bg-secondary/40 ring-2 ring-primary/30",
            )}
        >
            <span className="text-sm font-medium">{title}</span>
            <span className="text-xs text-muted-foreground">{hint}</span>
        </button>
    );
}

/** สวิตช์เปิด/ปิด (ใช้ซ้ำที่หน้าธีม → logo-anim-fields.tsx) */
export function Switch({
    checked,
    onChange,
    title,
    hint,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    title: string;
    hint: string;
}) {
    return (
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border bg-background p-4">
            <span>
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
            <input
                type="checkbox"
                role="switch"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="peer sr-only"
            />
            <span
                aria-hidden="true"
                className="relative h-6 w-11 shrink-0 rounded-full bg-muted-foreground/30 transition-colors peer-checked:bg-primary peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/60 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
            />
        </label>
    );
}

/** รูปจอเล็กๆ บอกตำแหน่ง toast */
function PositionIcon({ pos }: { pos: UiSettings["toast_position"] }) {
    const top = pos.startsWith("top");
    const right = pos.endsWith("right");
    return (
        <span aria-hidden="true" className="relative block h-12 w-16 rounded-md border-2 border-muted-foreground/30">
            <span
                className={cn(
                    "absolute h-2 w-7 rounded-full bg-primary",
                    top ? "top-1" : "bottom-1",
                    right ? "right-1" : "left-1/2 -translate-x-1/2",
                )}
            />
        </span>
    );
}

/** เนื้อหาตัวอย่างใน Drawer / Bottom Sheet */
function DemoLines() {
    return (
        <div className="flex flex-col gap-3 pb-4">
            {["หน้าแรก", "สินค้าทั้งหมด", "โปรโมชั่น", "คำสั่งซื้อของฉัน", "ติดต่อร้าน"].map((t) => (
                <div key={t} className="rounded-lg border bg-background px-4 py-3 text-sm">
                    {t}
                </div>
            ))}
        </div>
    );
}
