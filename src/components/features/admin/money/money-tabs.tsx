"use client";

import { Landmark, QrCode, Wallet } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const ICONS = { qr: QrCode, accounts: Wallet, wepay: Landmark };
export type MoneyTab = {
    key: keyof typeof ICONS;
    label: string;
    /** ค่าปัจจุบันตัวใหญ่ เช่น ชื่อผู้ให้บริการ / ยอดเงิน */
    value: ReactNode;
    hint: ReactNode;
    panel: ReactNode;
};

/**
 * การ์ดสรุปของศูนย์การเงิน กดเพื่อเปิดหัวข้อ (หน้า /admin/money)
 *   ทุกหัวข้ออยู่ในหน้าเดียวตลอด แค่ซ่อนไว้ → สลับไปมาแล้วค่าที่กรอกค้างไม่หาย
 *   ลิงก์จากหน้าอื่น เช่น /admin/money#fluxgate เปิดหัวข้อที่มีการ์ดนั้นแล้วเลื่อนไปให้
 */
export default function MoneyTabs({ tabs }: { tabs: MoneyTab[] }) {
    const [active, setActive] = useState(tabs[0]?.key);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const open = () => {
            const id = location.hash.slice(1);
            const target = id ? document.getElementById(id) : null;
            const panel = target?.closest<HTMLElement>("[data-money-panel]");
            if (!target || !panel || !root.current?.contains(panel)) return;
            setActive(panel.dataset.moneyPanel as MoneyTab["key"]);
            requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
        };
        open();
        window.addEventListener("hashchange", open);
        return () => window.removeEventListener("hashchange", open);
    }, []);

    return (
        <div ref={root} className="space-y-5">
            <div role="group" aria-label="หัวข้อในศูนย์การเงิน" className="grid gap-3 sm:grid-cols-3">
                {tabs.map((t) => {
                    const Icon = ICONS[t.key];
                    const on = t.key === active;
                    return (
                        <button
                            key={t.key}
                            type="button"
                            aria-pressed={on}
                            aria-controls={`money-${t.key}`}
                            onClick={() => setActive(t.key)}
                            className={cn(
                                "flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-3 text-start shadow-sm transition sm:items-start sm:p-4",
                                "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                                on ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/50",
                            )}
                        >
                            <span
                                className={cn(
                                    "grid size-11 shrink-0 place-items-center rounded-xl transition",
                                    on ? "bg-primary text-primary-foreground" : "bg-pastel-pink text-primary",
                                )}
                            >
                                <Icon className="size-5" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-xs text-muted-foreground">{t.label}</span>
                                <span className="block truncate font-display text-lg font-semibold leading-snug tabular-nums">
                                    {t.value}
                                </span>
                                <span className="block text-xs text-muted-foreground">{t.hint}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
            {tabs.map((t) => (
                <div key={t.key} id={`money-${t.key}`} data-money-panel={t.key} hidden={t.key !== active}>
                    {t.panel}
                </div>
            ))}
        </div>
    );
}
