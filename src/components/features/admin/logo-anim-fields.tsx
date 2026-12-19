"use client";

import { Switch } from "@/components/features/admin/ui-editor";
import { Button } from "@/components/ui/button";
import { LOGO_ANIM_STYLES, type LogoAnimSettings } from "@/lib/theme";

/**
 * ช่องตั้งค่า "แอนิเมชันโลโก้" ในหน้าธีมหลังบ้าน (theme-editor.tsx)
 * ค่าเก็บใน setting theme.logo_anim → หัวเว็บใช้ผ่าน AnimatedLogo (components/ui/animated-logo.tsx)
 * ตัวอย่างสดอยู่ในกล่อง #theme-preview ของ theme-editor.tsx
 */
export function LogoAnimFields({
    value,
    onChange,
}: {
    value: LogoAnimSettings;
    onChange: (patch: Partial<LogoAnimSettings>) => void;
}) {
    const off = !value.enabled;
    return (
        <section className="flex flex-col gap-4">
            <h2 className="text-lg">แอนิเมชันโลโก้</h2>
            <Switch
                checked={value.enabled}
                onChange={(enabled) => onChange({ enabled })}
                title="เปิดแอนิเมชันโลโก้"
                hint="โลโก้และชื่อร้านบนหัวเว็บค่อยๆ ปรากฏเมื่อเข้าเว็บ · ปิด = แสดงนิ่งแบบเดิม"
            />

            <fieldset disabled={off} className="flex flex-col gap-4 disabled:opacity-50">
                <div className="flex flex-col gap-2">
                    <span className="text-sm">รูปแบบ</span>
                    <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="รูปแบบแอนิเมชันโลโก้">
                        {LOGO_ANIM_STYLES.map((s) => (
                            <Button
                                key={s.key}
                                type="button"
                                size="sm"
                                variant={value.style === s.key ? "soft" : "outline"}
                                aria-pressed={value.style === s.key}
                                onClick={() => onChange({ style: s.key })}
                            >
                                {s.label}
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="การเล่นซ้ำ">
                    <span className="text-sm">การเล่น</span>
                    {([
                        [true, "วนซ้ำ"],
                        [false, "เล่นครั้งเดียว"],
                    ] as const).map(([loop, label]) => (
                        <Button
                            key={label}
                            type="button"
                            size="sm"
                            variant={value.loop === loop ? "soft" : "ghost"}
                            aria-pressed={value.loop === loop}
                            onClick={() => onChange({ loop })}
                        >
                            {label}
                        </Button>
                    ))}
                </div>

                <label className="flex flex-col gap-1 text-sm">
                    ความเร็ว: {value.speed.toFixed(2)}×
                    <input
                        type="range"
                        min={0.5}
                        max={2}
                        step={0.25}
                        value={value.speed}
                        onChange={(e) => onChange({ speed: Number(e.target.value) })}
                        className="accent-[var(--primary)]"
                    />
                </label>

                <label className="flex flex-col gap-1 text-sm">
                    เวลาค้างก่อนซ่อน: {value.hold.toFixed(1)} วินาที {!value.loop && <span className="text-xs text-muted-foreground">(ใช้ตอนวนซ้ำ / แบบแสงวิ่ง)</span>}
                    <input
                        type="range"
                        min={1}
                        max={6}
                        step={0.5}
                        value={value.hold}
                        onChange={(e) => onChange({ hold: Number(e.target.value) })}
                        className="accent-[var(--primary)]"
                    />
                </label>

                <Switch
                    checked={value.hover}
                    onChange={(hover) => onChange({ hover })}
                    title="เล่นใหม่เมื่อชี้หรือแตะโลโก้"
                    hint="กดโลโก้ยังกลับหน้าแรกได้ตามปกติ"
                />
            </fieldset>
            <p className="text-xs text-muted-foreground">
                ลูกค้าที่ตั้งเครื่องให้ลดการเคลื่อนไหว หรือร้านตั้ง &quot;การเคลื่อนไหว = ปิด&quot; ในหน้าตา &amp; การเคลื่อนไหว จะเห็นโลโก้นิ่ง
            </p>
        </section>
    );
}
