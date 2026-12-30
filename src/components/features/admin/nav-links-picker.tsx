"use client";

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

import { AppIcon } from "@/components/ui/app-icon";
import { NAV_LINK_OPTIONS } from "@/lib/nav-links";
import { cn } from "@/lib/utils";

/**
 * เลือก + เรียงลิงก์เมนู (ใช้ใน channels-editor.tsx: แท็บหัวเว็บ / ปุ่มลัดหน้าแรก)
 *   รายการที่เลือก = เรียงตามลำดับ กดลูกศรขึ้น/ลง · กด X เอาออก
 *   ด้านล่าง = ลิงก์ที่ยังไม่ได้เลือก กดเพื่อเพิ่มท้ายรายการ
 *   active = id ที่ร้านเปิดอยู่จริงตอนนี้ (ที่ไม่อยู่ในนี้ ขึ้นป้าย "ปิดอยู่" = เลือกไว้ได้แต่หน้าเว็บยังไม่แสดง)
 */
export function NavLinksPicker({
    title,
    hint,
    value,
    onChange,
    active,
    max,
    closed = [],
}: {
    title: string;
    hint: string;
    value: string[];
    onChange: (next: string[]) => void;
    active: Set<string>;
    max: number;
    /** ลิงก์ที่ร้านนี้เปิดไม่ได้ (เว็บเช่าไม่มี wePAY) → ไม่แสดงให้เลือก */
    closed?: string[];
}) {
    const options = NAV_LINK_OPTIONS.filter((l) => !closed.includes(l.id));
    const byId = new Map(options.map((l) => [l.id, l]));
    const chosen = value.filter((id) => byId.has(id));
    const rest = options.filter((l) => !chosen.includes(l.id));
    // สลับตำแหน่ง i กับ j
    const swap = (i: number, j: number) => {
        const next = [...chosen];
        [next[i], next[j]] = [next[j]!, next[i]!];
        onChange(next);
    };
    const btn = "grid size-8 place-items-center rounded-lg hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent";

    return (
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            <div>
                <h3 className="font-medium">{title}</h3>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </div>

            <ol className="flex flex-col gap-1">
                {chosen.length === 0 && <li className="text-sm text-muted-foreground">ยังไม่ได้เลือก (จะไม่แสดงอะไร)</li>}
                {chosen.map((id, i) => {
                    const l = byId.get(id)!;
                    const off = !active.has(id);
                    return (
                        <li key={id} className="flex items-center gap-2 rounded-lg border border-border px-2 py-1.5 text-sm">
                            <span className="w-5 text-center text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                            <AppIcon name={l.icon} className={cn("size-4 shrink-0", off ? "text-muted-foreground" : "text-primary")} />
                            <span className={cn("min-w-0 flex-1 truncate", off && "text-muted-foreground")}>{l.label}</span>
                            {/* ป้ายแยกจากชื่อ ไม่โดนตัด "..." บนมือถือ · จอแคบเหลือคำสั้น "ปิดอยู่" */}
                            {off && (
                                <span className="shrink-0 text-xs text-warning">
                                    ปิดอยู่<span className="hidden sm:inline"> (ยังไม่แสดง)</span>
                                </span>
                            )}
                            <button type="button" className={btn} aria-label={`เลื่อน ${l.label} ขึ้น`} disabled={i === 0} onClick={() => swap(i, i - 1)}>
                                <ArrowUp className="size-4" />
                            </button>
                            <button type="button" className={btn} aria-label={`เลื่อน ${l.label} ลง`} disabled={i === chosen.length - 1} onClick={() => swap(i, i + 1)}>
                                <ArrowDown className="size-4" />
                            </button>
                            <button type="button" className={btn} aria-label={`เอา ${l.label} ออก`} onClick={() => onChange(chosen.filter((x) => x !== id))}>
                                <X className="size-4" />
                            </button>
                        </li>
                    );
                })}
            </ol>

            {rest.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    {rest.map((l) => (
                        <button
                            key={l.id}
                            type="button"
                            disabled={chosen.length >= max}
                            onClick={() => onChange([...chosen, l.id])}
                            className="flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1 text-sm text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-40"
                        >
                            <Plus className="size-3.5" aria-hidden="true" />
                            {l.label}
                        </button>
                    ))}
                </div>
            )}
            {chosen.length >= max && <p className="text-xs text-muted-foreground">เลือกได้สูงสุด {max} รายการ</p>}
        </section>
    );
}
