"use client";

import { useId, useState } from "react";

import { cn } from "@/lib/utils";

import { chartColor, money } from "./chart-utils";

/**
 * กราฟวงกลมสัดส่วนยอดขาย (Dashboard หลังบ้าน) ← ข้อมูล API GET /admin/sales-mix (adminService.salesMix)
 * แท็บสลับ: ประเภทสินค้า / วิธีชำระเงิน · ตรงกลาง = ยอดรวม · ข้างกราฟ = คำอธิบายสี + %
 * สีผูกกับ "ประเภท" ตายตัว (ไม่ใช่ตามอันดับ) → แอปพรีเมียมเป็นสีเดิมเสมอ แม้ยอดจะสลับอันดับ
 */
type Slice = { key: string; sales_satang: number; orders: number };

const KIND: Record<string, string> = {
    app: "แอปพรีเมียม",
    game: "เติมเกม",
    font: "ฟอนต์",
    mobile: "เติมเงินมือถือ",
    card: "บัตรเติมเงิน",
    membership: "สมาชิก VIP",
    line: "LINE", // สั้นไว้ ไม่ให้คำอธิบายล้นการ์ด
    robux: "Robux",
    discord: "Discord",
    bill: "จ่ายบิล",
};
/** ลำดับสีตายตัวของแต่ละ key (ตำแหน่งในลิสต์ = สีที่ 1–10 ใน dashboard.css) */
const KIND_ORDER = Object.keys(KIND);
const PAYMENT: Record<string, string> = {
    promptpay: "พร้อมเพย์",
    truemoney: "ทรูมันนี่",
    bank_transfer: "โอนผ่านธนาคาร",
    merchant_credit: "เครดิตร้านค้า",
    wallet: "กระเป๋าเงิน",
    card: "บัตรเครดิต",
};

const PAYMENT_ORDER = Object.keys(PAYMENT);
const colorOf = (order: string[], key: string) =>
    order.includes(key) ? chartColor(order.indexOf(key)) : "var(--muted-foreground)";

export default function SalesDonut({ byKind, byPayment }: { byKind: Slice[]; byPayment: Slice[] }) {
    const [tab, setTab] = useState<"kind" | "payment">("kind");
    const uid = useId();
    const slices = tab === "kind" ? byKind : byPayment;
    const names = tab === "kind" ? KIND : PAYMENT;
    const color = (key: string) => colorOf(tab === "kind" ? KIND_ORDER : PAYMENT_ORDER, key);
    const total = slices.reduce((n, s) => n + s.sales_satang, 0);
    const R = 52;
    const C = 2 * Math.PI * R;
    const gap = slices.length > 1 ? 3 : 0;
    let offset = 0;

    return (
        <div className="flex flex-col gap-3">
            <div role="tablist" aria-label="ดูสัดส่วนตาม" className="inline-flex self-start rounded-full bg-muted p-1 text-xs">
                {(
                    [
                        ["kind", "ประเภทสินค้า"],
                        ["payment", "วิธีชำระเงิน"],
                    ] as const
                ).map(([k, label]) => (
                    <button
                        key={k}
                        type="button"
                        role="tab"
                        aria-selected={tab === k}
                        aria-controls={`${uid}-panel`}
                        onClick={() => setTab(k)}
                        className={cn(
                            "rounded-full px-3 py-1 transition",
                            tab === k
                                ? "bg-card font-medium text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <div id={`${uid}-panel`} role="tabpanel" className="flex w-full items-center gap-4">
                {total === 0 ? (
                    <p className="w-full py-10 text-center text-sm text-muted-foreground">ยังไม่มียอดขายในช่วงนี้</p>
                ) : (
                    <>
                        <div className="relative size-32 shrink-0">
                            <svg
                                viewBox="0 0 140 140"
                                className="size-full -rotate-90"
                                role="img"
                                aria-label="สัดส่วนยอดขาย"
                            >
                                <circle cx="70" cy="70" r={R} fill="none" stroke="var(--muted)" strokeWidth="14" />
                                {slices.map((s) => {
                                    const len = (s.sales_satang / total) * C;
                                    const seg = (
                                        <circle
                                            key={s.key}
                                            cx="70"
                                            cy="70"
                                            r={R}
                                            fill="none"
                                            stroke={color(s.key)}
                                            strokeWidth="14"
                                            strokeLinecap={slices.length > 1 ? "round" : "butt"}
                                            strokeDasharray={`${Math.max(0.5, len - gap)} ${C}`}
                                            strokeDashoffset={-offset}
                                        >
                                            <title>{`${names[s.key] ?? s.key}: ${money(s.sales_satang)}`}</title>
                                        </circle>
                                    );
                                    offset += len;
                                    return seg;
                                })}
                            </svg>
                            <div className="absolute inset-0 grid place-items-center text-center">
                                <div>
                                    <span className="block font-display text-sm font-semibold tabular-nums">
                                        {money(total)}
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">ยอดรวม</span>
                                </div>
                            </div>
                        </div>
                        <ul className="grid min-w-0 flex-1 gap-1.5 text-sm">
                            {slices.map((s) => (
                                <li key={s.key} className="flex items-center gap-2">
                                    <span
                                        className="size-2.5 shrink-0 rounded-full"
                                        style={{ background: color(s.key) }}
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0 flex-1 truncate">{names[s.key] ?? s.key}</span>
                                    <b className="text-right tabular-nums" title={`${s.orders} ออเดอร์`}>
                                        {Math.round((s.sales_satang / total) * 100)}%
                                    </b>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        </div>
    );
}
