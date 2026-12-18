"use client";

import { Ban, Plus, RotateCcw, Trash2 } from "lucide-react";

import { assetUpload } from "@/app/actions/admin";
import { ImageUploader } from "@/components/features/admin/image-uploader";
import { MARKET_TOPBAR, MARKET_TOPBAR_RIGHT, type ResolvedHomeDesign, SIGNUP_MASCOTS } from "@/lib/home-design";
import { IMAGE_PRESETS } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

type Fields = Pick<ResolvedHomeDesign, "items" | "signup_image_path" | "signup_title" | "signup_text" | "topbar" | "topbar_right" | "header">;

const inputClass = "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";

/**
 * ตั้งค่าเฉพาะเทมเพลต market (ร้านแน่น) ในหน้า /admin/settings/home_design
 *   ← home-design-editor.tsx · ค่าเก็บใน home_design (validators/home-design.ts)
 *   → หน้าร้านอ่านที่ components/features/home/store-showcase.tsx
 */
export function HomeMarketFields({ value, onChange }: { value: Fields; onChange: (change: Partial<Fields>) => void }) {
    const image = value.signup_image_path;
    const uploaded = image && !image.startsWith("/") ? image : null;
    const choices: { path: string | null; label: string }[] = [
        ...SIGNUP_MASCOTS.map((path, index) => ({ path, label: `มาสคอต ${index + 1}` })),
        { path: null, label: "ไม่ใช้รูป" },
    ];
    return (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-4 lg:col-span-2">
            <p className="text-sm font-semibold">ร้านแน่น: หัวเว็บ จำนวนสินค้า และแถบสมัครสมาชิก</p>
            {/* รูปแบบหัวเว็บ → home_design.header · แสดงที่ components/layout/site-header.tsx */}
            <label className="grid max-w-xs gap-1.5 text-sm">
                รูปแบบหัวเว็บ (จอคอม)
                <select
                    className={inputClass}
                    value={value.header}
                    onChange={(event) => onChange({ header: event.target.value === "stack" ? "stack" : "bar" })}
                >
                    <option value="bar">แถวเดียว: โลโก้ซ้าย เมนู ไอคอนขวา</option>
                    <option value="stack">3 ชั้น: แถบบนสุด ช่องค้นหา แถวเมนูหมวด</option>
                </select>
            </label>
            <label className="grid max-w-xs gap-1.5 text-sm">
                จำนวนสินค้าต่อส่วน
                <select
                    className={inputClass}
                    value={value.items}
                    onChange={(event) => onChange({ items: Number(event.target.value) })}
                >
                    {[6, 12, 18, 24].map((n) => (
                        <option key={n} value={n}>
                            {n} รายการ
                        </option>
                    ))}
                </select>
            </label>

            <fieldset className="grid gap-2">
                <legend className="mb-1.5 text-sm">รูปการ์ตูนในแถบสมัครสมาชิก</legend>
                <div className="flex flex-wrap gap-2">
                    {choices.map(({ path, label }) => (
                        <button
                            key={label}
                            type="button"
                            aria-label={label}
                            aria-pressed={image === path}
                            onClick={() => onChange({ signup_image_path: path })}
                            className={cn(
                                "grid size-16 place-items-center overflow-hidden rounded-xl border-2 bg-muted",
                                image === path ? "border-primary" : "border-transparent hover:border-border",
                            )}
                        >
                            {path ? (
                                <img src={path} alt="" width={64} height={64} className="size-full object-contain" />
                            ) : (
                                <Ban className="size-6 text-muted-foreground" aria-hidden="true" />
                            )}
                        </button>
                    ))}
                </div>
                <div className="max-w-48">
                    <p className="mb-1 text-xs text-muted-foreground">หรืออัปโหลดรูปของร้านเอง (แนะนำพื้นโปร่งใส)</p>
                    <ImageUploader
                        value={uploaded}
                        onChange={(path) => onChange({ signup_image_path: path ?? SIGNUP_MASCOTS[0]! })}
                        preset={IMAGE_PRESETS.logo}
                        requestUpload={assetUpload.bind(null, "branding")}
                    />
                </div>
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                    หัวข้อ
                    <input
                        className={inputClass}
                        maxLength={60}
                        value={value.signup_title}
                        onChange={(event) => onChange({ signup_title: event.target.value })}
                    />
                </label>
                <label className="grid gap-1.5 text-sm">
                    ข้อความ
                    <input
                        className={inputClass}
                        maxLength={120}
                        value={value.signup_text}
                        onChange={(event) => onChange({ signup_text: event.target.value })}
                    />
                </label>
            </div>
            {value.header === "stack" && (
                <>
                    <TopbarFields
                        title="แถบบนสุด (จอคอม): ข้อความตรงกลาง"
                        hint="ข้อความสั้นๆ เหนือโลโก้ สูงสุด 6 ข้อ · ลิงก์สมัครสมาชิกซ่อนเองเมื่อลูกค้าเข้าระบบแล้ว"
                        max={6}
                        defaults={MARKET_TOPBAR}
                        value={value.topbar}
                        onChange={(topbar) => onChange({ topbar })}
                    />
                    <TopbarFields
                        title="แถบบนสุด (จอคอม): ลิงก์ด้านขวา"
                        hint="เช่น ช่วยเหลือ → /faq · ติดต่อเรา → /contact สูงสุด 4 ข้อ"
                        max={4}
                        defaults={MARKET_TOPBAR_RIGHT}
                        value={value.topbar_right}
                        onChange={(topbar_right) => onChange({ topbar_right })}
                    />
                </>
            )}
            <p className="text-xs text-muted-foreground">
                เมื่อเผยแพร่เทมเพลตนี้ แถบล่างบนมือถือจะเป็นแบบกระจก มีตะกร้าอยู่ตรงกลาง ส่วนจอคอมไม่มีแถบล่างและเมนูข้าง
                (ใช้เมนูบนหัวเว็บแทน)
            </p>
        </div>
    );
}

/**
 * แก้รายการข้อความ/ลิงก์ของแถบบนสุดหัวเว็บร้านแน่น (จอคอม)
 *   → home_design.topbar (ตรงกลาง) / topbar_right (ด้านขวา) · แสดงที่ components/layout/site-header.tsx
 * ลิงก์ต้องเป็นหน้าในเว็บ (ขึ้นต้นด้วย /) หรือเว้นว่าง = ข้อความเฉยๆ · ลบหมด = ไม่แสดง
 */
function TopbarFields({ title, hint, max, defaults, value, onChange }: {
    title: string;
    hint: string;
    max: number;
    defaults: Fields["topbar"];
    value: Fields["topbar"];
    onChange: (items: Fields["topbar"]) => void;
}) {
    const edit = (index: number, change: Partial<Fields["topbar"][number]>) =>
        onChange(value.map((item, i) => (i === index ? { ...item, ...change } : item)));
    return (
        <fieldset className="grid gap-2">
            <legend className="mb-1 text-sm font-semibold">{title}</legend>
            <p className="text-xs text-muted-foreground">
                {hint} · ลิงก์ขึ้นต้นด้วย / หรือเว้นว่างถ้าไม่ต้องการลิงก์ · ลบหมด = ไม่แสดง
            </p>
            {value.map((item, index) => (
                <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <input
                        className={inputClass}
                        aria-label={`${title} ข้อความที่ ${index + 1}`}
                        placeholder="ข้อความ"
                        maxLength={40}
                        value={item.label}
                        onChange={(event) => edit(index, { label: event.target.value })}
                    />
                    <input
                        className={inputClass}
                        aria-label={`${title} ลิงก์ของข้อความที่ ${index + 1}`}
                        placeholder="ลิงก์ (เว้นว่างได้) เช่น /promotions"
                        maxLength={200}
                        value={item.href}
                        onChange={(event) => edit(index, { href: event.target.value.trim() })}
                    />
                    <button
                        type="button"
                        aria-label={`${title} ลบข้อความที่ ${index + 1}`}
                        onClick={() => onChange(value.filter((_, i) => i !== index))}
                        className="grid size-10 place-items-center rounded-lg border border-border text-destructive hover:bg-destructive/10"
                    >
                        <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                </div>
            ))}
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    disabled={value.length >= max}
                    onClick={() => onChange([...value, { label: "", href: "" }])}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-muted disabled:opacity-50"
                >
                    <Plus className="size-4" aria-hidden="true" />เพิ่มข้อความ
                </button>
                <button
                    type="button"
                    onClick={() => onChange(defaults)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-muted"
                >
                    <RotateCcw className="size-4" aria-hidden="true" />คืนค่าเริ่มต้น
                </button>
            </div>
        </fieldset>
    );
}
