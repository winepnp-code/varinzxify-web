"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

type Providers = { google: boolean; discord: boolean; facebook: boolean };

const choices: { id: keyof Providers; label: string }[] = [
    { id: "google", label: "Google" },
    { id: "discord", label: "Discord" },
    { id: "facebook", label: "Facebook" },
];

const defaults: Providers = { google: true, discord: true, facebook: true };

export default function AuthProvidersEditor({ value }: { value: Partial<Providers> }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [providers, setProviders] = useState<Providers>(() => ({ ...defaults, ...value }));
    const dirty = choices.some(({ id }) => providers[id] !== (value[id] ?? defaults[id]));

    return (
        <section className="max-w-2xl rounded-2xl border border-border bg-card p-5 shadow-sm">
            <fieldset className="space-y-3">
                <legend className="text-sm font-medium">วิธีเข้าสู่ระบบ</legend>
                {choices.map(({ id, label }) => (
                    <label
                        key={id}
                        className={cn(
                            "flex cursor-pointer items-center justify-between rounded-xl border p-4 transition",
                            providers[id] ? "border-primary/40" : "border-border",
                        )}
                    >
                        <span className="font-medium">{label}</span>
                        <input
                            type="checkbox"
                            role="switch"
                            checked={providers[id]}
                            onChange={(event) =>
                                setProviders((current) => ({ ...current, [id]: event.target.checked }))
                            }
                            className="size-4 accent-primary"
                        />
                    </label>
                ))}
            </fieldset>
            <p className="mt-4 text-xs text-muted-foreground">
                ตั้งค่า Client ID และ Secret ใน Supabase → Authentication → Sign In / Providers ก่อนเปิดใช้ ระบบจำลองบนเครื่องไม่รองรับ OAuth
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
                <span className="text-xs text-muted-foreground">เปิดทั้งสาม provider เป็นค่าเริ่มต้น</span>
            </div>
        </section>
    );
}
