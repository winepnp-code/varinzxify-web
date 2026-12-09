"use client";

import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";

import { MenuGlyph, MobileNav } from "@/components/layout/mobile-nav";
import { Button } from "@/components/ui/button";
import { SheetClose } from "@/components/ui/overlay";
import type { UiSettings } from "@/lib/ui-settings";

const BUTTONS = {
    classic: "มาตรฐาน",
    lift: "ลอยขึ้น",
    shine: "แสงกวาด",
    press: "ยุบตามแรงกด",
    trace: "เส้นขอบเน้น",
    icon: "ไอคอนขยับ",
    tint: "สีสว่างขึ้น",
    pulse: "เงาเรืองแสง",
} satisfies Record<UiSettings["button_effect"], string>;

const CHECKS = {
    native: "มาตรฐาน",
    rounded: "วงกลม",
    outline: "กรอบสี",
    bounce: "เครื่องหมายเด้ง",
} satisfies Record<UiSettings["check_effect"], string>;

const ICONS = {
    classic: "สามขีด",
    cross: "สามขีดเปลี่ยนเป็นกากบาท",
    offset: "ขีดเยื้อง",
    compact: "ขีดกลางสั้น",
} satisfies Record<UiSettings["menu_icon"], string>;

const MENUS = {
    slide: "เลื่อนจากขอบ",
    fold: "กางแผง",
    pop: "ลอยเข้ามา",
    stagger: "ทยอยแสดงรายการ",
} satisfies Record<UiSettings["menu_motion"], string>;

type MotionKey = "button_effect" | "check_effect" | "menu_icon" | "menu_motion";

export default function ComponentMotionPreview({
    ui,
    onChange,
}: {
    ui: UiSettings;
    onChange: <K extends MotionKey>(key: K, value: UiSettings[K]) => void;
}) {
    const [tested, setTested] = useState(false);
    const [checked, setChecked] = useState(false);
    const [glyphOpen, setGlyphOpen] = useState(false);
    return (
        <section className="rounded-xl border bg-card p-5 sm:p-6">
            <h2 className="text-base">ปุ่ม ช่องติ๊ก และเมนูมือถือ</h2>
            <p className="mt-1 text-sm text-muted-foreground">เลือกสไตล์แล้วลองใช้งานในตัวอย่างด้านล่าง</p>
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
                <div className="space-y-4 rounded-xl border border-border bg-background p-4">
                    <StyleSelect
                        title="เอฟเฟกต์ปุ่ม"
                        options={BUTTONS}
                        value={ui.button_effect}
                        onChange={(v) => {
                            onChange("button_effect", v);
                            setTested(false);
                        }}
                    />
                    <div
                        data-button-effect={ui.button_effect}
                        className="grid min-h-24 place-items-center rounded-lg bg-muted p-4"
                    >
                        <Button type="button" data-button-demo aria-pressed={tested} onClick={() => setTested(!tested)}>
                            {tested ? "กดแล้ว" : "ลองกดปุ่ม"}
                            {tested ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                        </Button>
                    </div>
                </div>
                <div className="space-y-4 rounded-xl border border-border bg-background p-4">
                    <StyleSelect
                        title="รูปแบบช่องติ๊ก"
                        options={CHECKS}
                        value={ui.check_effect}
                        onChange={(v) => onChange("check_effect", v)}
                    />
                    <label className="flex min-h-24 cursor-pointer items-center justify-center gap-3 rounded-lg bg-muted p-4 text-sm">
                        <input
                            type="checkbox"
                            data-preview-check={ui.check_effect}
                            checked={checked}
                            onChange={(e) => setChecked(e.target.checked)}
                            className="accent-primary"
                        />
                        รับข่าวสารจากร้าน
                    </label>
                </div>
                <div className="space-y-4 rounded-xl border border-border bg-background p-4">
                    <StyleSelect
                        title="ไอคอนเมนู"
                        options={ICONS}
                        value={ui.menu_icon}
                        onChange={(v) => onChange("menu_icon", v)}
                    />
                    <StyleSelect
                        title="แอนิเมชันเปิดเมนู"
                        options={MENUS}
                        value={ui.menu_motion}
                        onChange={(v) => onChange("menu_motion", v)}
                    />
                    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted p-2">
                        <MobileNav title="เมนูตัวอย่าง">
                            <ul className="space-y-2">
                                {["หน้าแรก", "สินค้าทั้งหมด", "ประวัติคำสั่งซื้อ", "ติดต่อร้าน"].map((label) => (
                                    <li key={label}>
                                        <SheetClose asChild>
                                            <Button type="button" variant="soft" className="w-full justify-start">
                                                {label}
                                            </Button>
                                        </SheetClose>
                                    </li>
                                ))}
                            </ul>
                        </MobileNav>
                        <span className="text-sm">ลองเปิดเมนู</span>
                        <button
                            type="button"
                            aria-label="ลองขยับไอคอน"
                            aria-pressed={glyphOpen}
                            onClick={() => setGlyphOpen(!glyphOpen)}
                            className="grid size-11 place-items-center rounded-full border border-border bg-card focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <MenuGlyph style={ui.menu_icon} open={glyphOpen} />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}

function StyleSelect<T extends string>({
    title,
    options,
    value,
    onChange,
}: {
    title: string;
    options: Record<T, string>;
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
            {title}
            <select
                className="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                value={value}
                onChange={(e) => onChange(e.target.value as T)}
            >
                {(Object.keys(options) as T[]).map((key) => (
                    <option key={key} value={key}>
                        {options[key]}
                    </option>
                ))}
            </select>
        </label>
    );
}
