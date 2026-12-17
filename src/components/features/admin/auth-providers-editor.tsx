"use client";

// หลังบ้าน → ลูกค้า → สมาชิก → เข้าสู่ระบบด้วยโซเชียล (/admin/settings/auth_providers)
// สวิตช์เปิด/ปิดปุ่ม Google · Discord · Facebook ในหน้า /login และ /register
//   บันทึก → saveSetting("auth_providers") → API settings (varinzxify-api/src/modules/settings/dtos/settings.dto.ts)
//   หน้าร้านอ่านค่าผ่าน enabledAuthProviders() (lib/auth-providers.ts) → social-auth-buttons.tsx
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { DiscordIcon, FacebookIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { GoogleIcon } from "@/components/ui/social-button";
import { cn } from "@/lib/utils";

type Providers = { google: boolean; discord: boolean; facebook: boolean };

const choices: { id: keyof Providers; label: string; icon: (p: { className?: string }) => React.ReactNode }[] = [
    { id: "google", label: "Google", icon: GoogleIcon },
    { id: "discord", label: "Discord", icon: DiscordIcon },
    { id: "facebook", label: "Facebook", icon: FacebookIcon },
];

// ค่าเริ่มต้นตรงกับ API (settings.dto.ts auth_providers) และ lib/auth-providers.ts
const defaults: Providers = { google: true, discord: true, facebook: true };

export default function AuthProvidersEditor({
    value,
    connected,
}: {
    value: Partial<Providers>;
    connected: (keyof Providers)[] | null;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [providers, setProviders] = useState<Providers>(() => ({ ...defaults, ...value }));
    const dirty = choices.some(({ id }) => providers[id] !== (value[id] ?? defaults[id]));

    return (
        <section className="max-w-2xl rounded-2xl border border-border bg-card p-5 shadow-sm">
            <fieldset>
                <legend className="text-sm font-medium">ปุ่มเข้าสู่ระบบ / สมัครสมาชิกด้วยโซเชียล</legend>
                <ul className="mt-3 space-y-3">
                    {choices.map(({ id, label, icon: Icon }) => {
                        const on = providers[id];
                        const ready = connected?.includes(id) ?? false;
                        return (
                            <li key={id}>
                                <label
                                    className={cn(
                                        "flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition",
                                        on ? "border-primary/40" : "border-border opacity-75",
                                    )}
                                >
                                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted">
                                        <Icon className="size-5" />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-medium">{label}</span>
                                        <span
                                            className={cn(
                                                "block text-xs font-medium",
                                                on ? "text-success" : "text-muted-foreground",
                                            )}
                                        >
                                            {on ? "แสดงปุ่มในหน้าเข้าสู่ระบบ" : "ปิดอยู่ ลูกค้าไม่เห็นปุ่มนี้"}
                                        </span>
                                        <span className="block text-xs text-muted-foreground">
                                            {connected === null
                                                ? "ตรวจสถานะ Supabase ไม่ได้"
                                                : ready
                                                  ? "เชื่อมต่อใน Supabase แล้ว"
                                                  : "ยังไม่ได้เปิดใน Supabase (ปุ่มจะกดไม่ได้)"}
                                        </span>
                                    </span>
                                    <input
                                        type="checkbox"
                                        role="switch"
                                        aria-label={`เข้าสู่ระบบด้วย ${label}`}
                                        checked={on}
                                        onChange={(event) =>
                                            setProviders((current) => ({ ...current, [id]: event.target.checked }))
                                        }
                                        className="peer sr-only"
                                    />
                                    {/* ตัวสวิตช์ (แบบเดียวกับ features-editor.tsx) */}
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "relative h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
                                            on ? "bg-primary" : "bg-muted-foreground/30",
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                                                on ? "left-[1.375rem]" : "left-0.5",
                                            )}
                                        />
                                    </span>
                                </label>
                            </li>
                        );
                    })}
                </ul>
            </fieldset>
            <p className="mt-4 text-xs text-muted-foreground">
                ปิดสวิตช์ = ซ่อนปุ่มนั้นจากหน้าเข้าสู่ระบบและสมัครสมาชิก · ปุ่มที่เปิดไว้จะกดได้เมื่อเชื่อมต่อผู้ให้บริการใน Supabase แล้ว
                (ระบบตรวจสถานะใหม่ทุกนาที)
            </p>
            <div className="mt-5 flex items-center justify-between gap-3">
                <Button
                    type="button"
                    loading={pending}
                    disabled={!dirty}
                    onClick={() =>
                        start(async () => {
                            const result = await saveSetting("auth_providers", providers);
                            toast.result(result, "บันทึกวิธีเข้าสู่ระบบแล้ว");
                            if (result.ok) router.refresh();
                        })
                    }
                >
                    บันทึก
                </Button>
                <Button type="button" variant="outline" onClick={() => router.refresh()}>
                    ตรวจสถานะอีกครั้ง
                </Button>
            </div>
        </section>
    );
}
