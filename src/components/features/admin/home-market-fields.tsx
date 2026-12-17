"use client";

import { Ban } from "lucide-react";

import { assetUpload } from "@/app/actions/admin";
import { ImageUploader } from "@/components/features/admin/image-uploader";
import { type ResolvedHomeDesign, SIGNUP_MASCOTS } from "@/lib/home-design";
import { IMAGE_PRESETS } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

type Fields = Pick<ResolvedHomeDesign, "items" | "signup_image_path" | "signup_title" | "signup_text">;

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
            <p className="text-sm font-semibold">ร้านแน่น: จำนวนสินค้าและแถบสมัครสมาชิก</p>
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
            <p className="text-xs text-muted-foreground">
                แถบล่างบนมือถือจะเปลี่ยนเป็น เมนูผู้ใช้งาน · แจกโค้ด · แจ้งเตือน · ตะกร้า เมื่อเผยแพร่เทมเพลตนี้
                (ปุ่มแจกโค้ดพาไปหน้าคูปองของลูกค้า แสดงเมื่อเปิดฟังก์ชันคูปอง)
            </p>
        </div>
    );
}
