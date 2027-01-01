"use client";

import { Check } from "lucide-react";
import Image from "next/image";

import { groupPacks, type PackGroup, type Token } from "@/lib/topup-packs";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

type Pack = { variant_id: string; name: string; price_satang: number; /** ราคาปลีกขีดฆ่า (ตัวแทน) */ retail_satang?: number };

// สีพื้นของแต่ละกลุ่ม: เหรียญคนละหน่วยคนละสี · ราคาพิเศษ/ซื้อครั้งแรก/บัตรสมาชิก มีสีประจำ
const UNIT_TINT = ["bg-pastel-lavender", "bg-pastel-sky", "bg-pastel-mint"];
const TINT = { sale: "bg-pastel-peach", first: "bg-pastel-mint", pass: "bg-pastel-pink" } as const;
const BADGE = { sale: "จำนวนจำกัด", first: "ซื้อครั้งแรก" } as const;

/** รูปเหรียญ/เพชร/คูปอง/กล่อง: แพ็กเกจใหญ่ขึ้นในกลุ่มเดียวกัน = ซ้อนหลายชิ้นขึ้น (1–3) */
function TokenStack({ token, count, className }: { token: Token; count: number; className?: string }) {
    return (
        <span aria-hidden="true" className={cn("flex items-center justify-center", className)}>
            {Array.from({ length: count }, (_, i) => (
                <Image key={i} alt="" src={`/topup/${token}.webp`} width={96} height={96} className={cn("size-12 drop-shadow-sm", i > 0 && "-ml-7")} />
            ))}
        </span>
    );
}

/**
 * ตัวเลือกแพ็กเกจแบบแยกกลุ่ม (lib/topup-packs.ts) ← game-topup-form.tsx (ทุกเกม) และ robux-form.tsx
 *   เหรียญ/เพชร = การ์ดรูป + จำนวนตัวใหญ่ · บัตรสมาชิก/แพ็กพิเศษ = แถวยาว อ่านชื่อและสิทธิ์ได้ครบ
 */
export function PackPicker({ packages, value, onSelect, labelledBy, disabled }: {
    packages: Pack[];
    value: string | undefined;
    onSelect: (variantId: string) => void;
    labelledBy: string;
    disabled?: boolean;
}) {
    const groups = groupPacks(packages);
    let units = 0;
    return (
        <div role="radiogroup" aria-labelledby={labelledBy} className="space-y-6">
            {groups.map((g) => (
                <Group key={g.key} group={g} tint={g.kind === "unit" ? UNIT_TINT[units++ % UNIT_TINT.length]! : TINT[g.kind]}
                    value={value} onSelect={onSelect} disabled={disabled} />
            ))}
        </div>
    );
}

function Group({ group: g, tint, value, onSelect, disabled }: {
    group: PackGroup<Pack>;
    tint: string;
    value: string | undefined;
    onSelect: (variantId: string) => void;
    disabled?: boolean;
}) {
    const row = g.kind === "pass";
    return (
        <div role="group" aria-label={g.title} className="space-y-3">
            <div className="flex items-center gap-3">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tint)}>
                    <Image alt="" src={`/topup/${g.token}.webp`} width={64} height={64} className="size-7" />
                </span>
                <div className="min-w-0">
                    <h3 className="font-semibold leading-tight">{g.title}</h3>
                    <p className="text-xs text-muted-foreground">{g.hint} · {g.packs.length} แพ็กเกจ</p>
                </div>
            </div>
            <div className={cn("grid gap-2.5", row ? "sm:grid-cols-2" : "grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-4")}>
                {g.packs.map((p, i) => {
                    const on = p.variant_id === value;
                    const price = (
                        <span className="font-semibold text-primary">
                            {formatTHB(p.price_satang)}
                            {p.retail_satang !== undefined && p.price_satang < p.retail_satang && (
                                <del className="ml-1.5 text-xs font-normal text-muted-foreground">{formatTHB(p.retail_satang)}</del>
                            )}
                        </span>
                    );
                    return (
                        <button
                            key={p.variant_id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            disabled={disabled}
                            onClick={() => onSelect(p.variant_id)}
                            className={cn(
                                "relative flex overflow-hidden rounded-2xl border bg-card text-sm transition",
                                row ? "items-stretch text-left" : "flex-col text-center",
                                on ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/50 hover:shadow-md",
                            )}
                        >
                            {on && (
                                <span aria-hidden="true" className="absolute right-1.5 top-1.5 z-10 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                                    <Check className="size-3.5" />
                                </span>
                            )}
                            <span className={cn("grid shrink-0 place-items-center", tint, row ? "w-16" : "h-20 w-full")}>
                                <TokenStack token={p.view.token} count={row ? 1 : 1 + Math.floor((i * 3) / g.packs.length)} />
                            </span>
                            <span className={cn("flex min-w-0 flex-1 flex-col p-2.5", row ? "gap-1 pr-7" : "gap-0.5")}>
                                {(g.kind === "sale" || g.kind === "first") && (
                                    <span className={cn("mx-auto rounded-full px-2 text-[11px] font-medium text-foreground", tint)}>{BADGE[g.kind]}</span>
                                )}
                                <span className={row ? "font-medium" : "break-words text-lg font-bold leading-tight"}>{p.view.title}</span>
                                {p.view.unit && <span className="line-clamp-2 text-xs text-muted-foreground">{p.view.unit}</span>}
                                {p.view.note && <span className="text-xs text-muted-foreground">{p.view.note}</span>}
                                <span className="mt-auto pt-1.5">{price}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
