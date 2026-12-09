"use client";

import { Copy, Eye, EyeOff } from "lucide-react";
import { useState, useTransition } from "react";

import { revealDelivery } from "@/app/actions/account";
import { Button } from "@/components/ui/button";

/** ข้อมูลบัญชีถอดรหัสเมื่อกดดูเท่านั้น และไม่เก็บไว้ในหน้าเว็บ/แคช */
export default function RevealDelivery({ orderItemId }: { orderItemId: string }) {
    const [secrets, setSecrets] = useState<string[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();

    if (secrets) {
        return (
            <div className="flex flex-col gap-2 rounded-xl bg-pastel-mint/60 p-4">
                {secrets.length ? (
                    secrets.map((s, i) => (
                        <div key={i} className="flex items-start justify-between gap-3">
                            <pre className="whitespace-pre-wrap break-all font-sans text-sm">{s}</pre>
                            <button
                                type="button"
                                aria-label="คัดลอก"
                                className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-card"
                                onClick={() => navigator.clipboard.writeText(s)}
                            >
                                <Copy className="size-4" aria-hidden="true" />
                            </button>
                        </div>
                    ))
                ) : (
                    <p className="text-sm">ทีมงานส่งข้อมูลการใช้งานทางอีเมลแล้ว</p>
                )}
                <Button variant="ghost" size="sm" className="w-fit" onClick={() => setSecrets(null)}>
                    <EyeOff aria-hidden="true" />
                    ซ่อน
                </Button>
            </div>
        );
    }
    return (
        <div className="flex flex-col gap-1">
            <Button
                variant="soft"
                size="sm"
                className="w-fit"
                disabled={pending}
                onClick={() =>
                    start(async () => {
                        const res = await revealDelivery(orderItemId);
                        if (res.ok) setSecrets(res.data.secrets);
                        else setError(res.message);
                    })
                }
            >
                <Eye aria-hidden="true" />
                ดูข้อมูลการใช้งาน
            </Button>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
}
