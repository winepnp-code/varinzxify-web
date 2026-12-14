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
                        <span className="font-medium">
                            {label}
                            <span className="block text-xs text-muted-foreground">
                                {connected === null
                                    ? "ตรวจสถานะไม่ได้"
                                    : connected.includes(id)
                                      ? "เปิดใน Supabase แล้ว"
                                      : "ยังไม่ได้เปิดใน Supabase"}
                            </span>
                        </span>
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
                สวิตช์เลือกปุ่มที่แสดงในร้าน ลูกค้าจะกดปุ่มได้เมื่อเปิดผู้ให้บริการใน Supabase แล้ว ระบบตรวจสถานะใหม่ทุกนาทีเมื่อเปิดหน้า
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
