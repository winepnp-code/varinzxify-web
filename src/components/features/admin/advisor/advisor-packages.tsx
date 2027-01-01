"use client";

import Link from "next/link";
import { useState } from "react";

import { ADMIN_CARD, thb } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AdvisorFlag } from "@api/modules/advisor/advisor.math";
import type { AdvisorRow } from "@api/modules/advisor/advisor.service";

const FLAG: Record<AdvisorFlag, { label: string; tone: "pink" | "peach" | "neutral" }> = {
    loss_wholesale: { label: "ขายส่งขาดทุน", tone: "pink" },
    loss_retail: { label: "ขายปลีกขาดทุน", tone: "pink" },
    no_cost: { label: "ยังไม่ได้กรอกทุน", tone: "peach" },
    out: { label: "ของหมด", tone: "peach" },
    low: { label: "ใกล้หมด", tone: "peach" },
    expiring: { label: "จอใกล้หมดอายุ", tone: "peach" },
    slow: { label: "ขายช้า", tone: "neutral" },
};

const day = (iso: string) =>
    new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "Asia/Bangkok" });

/** รายแพ็กเกจ: เรื่องที่ทำให้เสียเงินอยู่บนสุด (API เรียงมาแล้ว) */
export default function AdvisorPackages({ rows }: { rows: AdvisorRow[] }) {
    const urgent = rows.filter((r) => r.flags.length > 0);
    const [all, setAll] = useState(urgent.length === 0);
    return (
        <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <h2 className="mr-auto text-lg font-semibold">รายแพ็กเกจ</h2>
                <Button size="sm" variant={all ? "outline" : "default"} aria-pressed={!all} onClick={() => setAll(false)}>
                    ต้องดู {urgent.length}
                </Button>
                <Button size="sm" variant={all ? "default" : "outline"} aria-pressed={all} onClick={() => setAll(true)}>
                    ทั้งหมด {rows.length}
                </Button>
            </div>
            <ul className="grid items-start gap-3 lg:grid-cols-2">
                {(all ? rows : urgent).map((r) => (
                    <PackageCard key={r.variant_id} r={r} />
                ))}
            </ul>
            {!all && urgent.length === 0 && (
                <p className={`${ADMIN_CARD} p-6 text-center text-sm text-muted-foreground`}>ไม่มีแพ็กเกจที่ต้องรีบดู</p>
            )}
        </section>
    );
}

function PackageCard({ r }: { r: AdvisorRow }) {
    const old = r.price_history.slice(1);
    return (
        <li className={`${ADMIN_CARD} space-y-3 p-4 text-sm`}>
            <div className="flex flex-wrap items-start gap-2">
                <Link href={`/admin/products/${r.product_id}`} className="mr-auto font-medium hover:underline">
                    {r.name}
                </Link>
                {r.flags.map((f) => (
                    <Badge key={f} tone={FLAG[f].tone}>
                        {FLAG[f].label}
                    </Badge>
                ))}
            </div>

            {r.cost_satang === null ? (
                <p className="rounded-xl bg-muted p-3 text-muted-foreground">
                    กรอกทุนตอนลงสต๊อก หรือที่ราคาทุนของแพ็กเกจ แล้วระบบจะคิดราคาให้
                </p>
            ) : (
                <>
                    <p className="text-muted-foreground">
                        ทุนจอละ <b className="text-foreground tabular-nums">{thb(r.cost_satang)}</b> ({thb(r.unit_cost_satang)} เผื่อขายได้{" "}
                        {r.sell_percent}%{r.sell_from_history ? " จากประวัติจริง" : " ตามที่ตั้งไว้"}) · ห้ามขายต่ำกว่า{" "}
                        <b className="text-foreground tabular-nums">{thb(r.break_even_satang)}</b>
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                        <Price label="ราคาส่ง" now={r.wholesale_satang} profit={r.wholesale_profit_satang} suggest={r.suggest_wholesale_satang} />
                        <Price label="ราคาปลีก" now={r.retail_satang} profit={r.retail_profit_satang} suggest={r.suggest_retail_satang} />
                    </div>
                </>
            )}

            <p>
                เหลือ <b className="tabular-nums">{r.available}</b> จอ
                {r.days_left !== null && r.available > 0 && ` พอขายราว ${r.days_left} วัน`} · 30 วันขายได้{" "}
                <b className="tabular-nums">{r.sold_30d}</b> จอ
                {r.sold_wholesale_30d > 0 && ` (ส่ง ${r.sold_wholesale_30d})`}
                {r.expiring_7d > 0 && ` · หมดอายุใน 7 วัน ${r.expiring_7d} จอ`}
            </p>
            {r.restock_accounts > 0 && (
                <p className="font-medium text-primary">
                    ควรเติม {r.restock_accounts} บัญชี (บัญชีละ {r.units_per_account} จอ)
                </p>
            )}
            {r.flags.includes("slow") && <p className="text-muted-foreground">ขายช้า ซื้อเมื่อมีออเดอร์จะเสี่ยงค้างน้อยกว่า</p>}

            {old.length > 0 && (
                <details>
                    <summary className="cursor-pointer text-muted-foreground">ราคาที่เคยตั้ง {old.length} ครั้ง</summary>
                    <ul className="mt-2 space-y-1 text-muted-foreground">
                        {r.price_history.map((p, i) => (
                            <li key={p.at ?? "start"} className="flex flex-wrap justify-between gap-x-3 tabular-nums">
                                <span>{p.at ? `ตั้งแต่ ${day(p.at)}` : "ก่อนหน้านั้น"}{i === 0 && " (ตอนนี้)"}</span>
                                <span>
                                    ส่ง {thb(p.wholesale_satang)} · ปลีก {thb(p.retail_satang)}
                                    {p.cost_satang !== null && ` · ทุน ${thb(p.cost_satang)}`}
                                </span>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </li>
    );
}

function Price({ label, now, profit, suggest }: { label: string; now: number | null; profit: number | null; suggest: number | null }) {
    return (
        <div className="rounded-xl bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-base font-semibold tabular-nums">{now === null ? "ยังไม่ได้ตั้ง" : thb(now)}</p>
            {profit !== null && (
                <p className={cn("text-xs tabular-nums", profit < 0 ? "text-destructive" : "text-success")}>
                    {profit < 0 ? `ขาดทุน ${thb(-profit)}` : `กำไร ${thb(profit)}`}
                </p>
            )}
            {/* ราคาถึงเป้าแล้วไม่ต้องชวนให้ลดลงมา */}
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {now !== null && suggest !== null && now >= suggest ? "ได้กำไรตามที่ตั้งแล้ว" : `แนะนำ ${thb(suggest)}`}
            </p>
        </div>
    );
}
