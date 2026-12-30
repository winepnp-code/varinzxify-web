"use client";

import { useEffect, useId, useRef, useState } from "react";

import { money, moneyShort, smoothPath } from "./chart-utils";

/**
 * กราฟแนวโน้มยอดขาย (Dashboard หลังบ้าน) ← API GET /admin/sales-series (adminService.salesSeries)
 * เส้นหลัก = ช่วงที่เลือก (เส้นไล่สีธีม + พื้นจาง) · เส้นประ = ช่วงก่อนหน้าความยาวเท่ากัน (ไว้เทียบ)
 * ชี้/แตะ → เส้นแนวตั้ง + กล่องบอกยอดวันนั้น · มีตารางซ่อนสำหรับโปรแกรมอ่านหน้าจอ
 */
type Point = { date: string; sales_satang: number; orders: number };

const H = 130; // ความสูงพื้นที่กราฟ (px)
const PAD = { top: 10, right: 10, bottom: 22, left: 44 };

/** วันที่แบบย่อ "11 ธ.ค." */
const shortDate = (iso: string) =>
    new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("th-TH", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Bangkok",
    });

/** ปัดค่าสูงสุดของแกนเป็นเลขกลมๆ (1, 2, 2.5, 5 × 10^n) */
function niceMax(v: number) {
    if (v <= 0) return 10_000; // ฿100
    const exp = 10 ** Math.floor(Math.log10(v));
    const n = v / exp;
    const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return step * exp;
}

export default function TrendChart({ data, prev }: { data: Point[]; prev?: Point[] }) {
    const uid = useId().replace(/:/g, "");
    const box = useRef<HTMLDivElement>(null);
    const [W, setW] = useState(640);
    const [hover, setHover] = useState<number | null>(null);

    // วัดความกว้างจริง → ตัวอักษรบนกราฟคมชัด ไม่ยืด
    useEffect(() => {
        const el = box.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e!.contentRect.width))));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const n = data.length;
    const top = niceMax(Math.max(...data.map((d) => d.sales_satang), ...(prev ?? []).map((d) => d.sales_satang), 1));
    const plotW = W - PAD.left - PAD.right;
    const plotH = H - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (n <= 1 ? plotW : (i / (n - 1)) * plotW);
    const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
    const cur: [number, number][] = data.map((d, i) => [x(i), y(d.sales_satang)]);
    const before: [number, number][] = (prev ?? []).slice(-n).map((d, i) => [x(i), y(d.sales_satang)]);
    const line = smoothPath(cur);
    const base = PAD.top + plotH;
    // ป้ายวันที่: ไม่เกิน 7 ป้าย และห่างกันอย่างน้อย ~56px (จอแคบป้ายจะน้อยลงเอง)
    const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.min(7, Math.floor(plotW / 56)))));
    const h = hover === null ? null : data[hover];
    const hp = hover === null ? null : (prev ?? []).slice(-n)[hover];

    function pick(clientX: number) {
        const rect = box.current?.getBoundingClientRect();
        if (!rect || n === 0) return;
        const px = clientX - rect.left;
        const i = Math.round(((px - PAD.left) / plotW) * (n - 1));
        setHover(Math.min(n - 1, Math.max(0, i)));
    }

    return (
        <div ref={box} className="relative w-full select-none" style={{ height: H }}>
            <svg
                width={W}
                height={H}
                viewBox={`0 0 ${W} ${H}`}
                className="block touch-pan-y"
                role="img"
                aria-label="กราฟยอดขายรายวัน"
                onPointerMove={(e) => pick(e.clientX)}
                onPointerDown={(e) => pick(e.clientX)}
                onPointerLeave={() => setHover(null)}
            >
                <defs>
                    <linearGradient id={`tl-${uid}`} x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0%" stopColor="var(--vz-line-end)" />
                        <stop offset="100%" stopColor="var(--vz-c1)" />
                    </linearGradient>
                    <linearGradient id={`tf-${uid}`} x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--vz-c1)" stopOpacity="0.24" />
                        <stop offset="70%" stopColor="var(--vz-c1)" stopOpacity="0.05" />
                        <stop offset="100%" stopColor="var(--vz-c1)" stopOpacity="0" />
                    </linearGradient>
                </defs>

                {/* เส้นตารางแนวนอน 3 ระดับ + ป้ายแกน (สีจาง ไม่แย่งสายตา) */}
                {[0, 0.5, 1].map((f) => (
                    <g key={f}>
                        <line
                            x1={PAD.left}
                            x2={W - PAD.right}
                            y1={y(top * f)}
                            y2={y(top * f)}
                            stroke="var(--vz-grid)"
                            strokeDasharray={f === 0 ? undefined : "3 5"}
                        />
                        <text
                            x={PAD.left - 8}
                            y={y(top * f) + 4}
                            textAnchor="end"
                            fontSize="11"
                            fill="var(--muted-foreground)"
                        >
                            {moneyShort(top * f)}
                        </text>
                    </g>
                ))}
                {data.map((d, i) =>
                    (i % labelEvery === 0 && n - 1 - i >= labelEvery) || i === n - 1 ? (
                        <text
                            key={d.date}
                            x={x(i)}
                            y={H - 6}
                            textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
                            fontSize="11"
                            fill="var(--muted-foreground)"
                        >
                            {shortDate(d.date)}
                        </text>
                    ) : null,
                )}

                {/* ช่วงก่อนหน้า (เส้นประสีเทา) */}
                {before.length > 1 && (
                    <path
                        d={smoothPath(before)}
                        fill="none"
                        stroke="var(--vz-prev)"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                        strokeLinecap="round"
                        className="vz-dash-fade"
                    />
                )}

                {/* ช่วงที่เลือก: พื้นจาง + เส้นไล่สี */}
                {cur.length > 1 && (
                    <>
                        <path
                            d={`${line} L${cur[n - 1]![0]} ${base} L${cur[0]![0]} ${base} Z`}
                            fill={`url(#tf-${uid})`}
                            className="vz-dash-fade"
                        />
                        <path
                            d={line}
                            pathLength={1}
                            fill="none"
                            stroke={`url(#tl-${uid})`}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="vz-dash-draw"
                        />
                    </>
                )}

                {/* จุดล่าสุด */}
                {n > 0 && hover === null && (
                    <circle
                        cx={cur[n - 1]![0]}
                        cy={cur[n - 1]![1]}
                        r="4"
                        fill="var(--vz-c1)"
                        stroke="var(--card)"
                        strokeWidth="2"
                    />
                )}

                {/* เส้นชี้ + จุดของวันที่ชี้ */}
                {hover !== null && (
                    <g pointerEvents="none">
                        <line
                            x1={x(hover)}
                            x2={x(hover)}
                            y1={PAD.top}
                            y2={base}
                            stroke="var(--muted-foreground)"
                            strokeOpacity="0.5"
                        />
                        {before[hover] && (
                            <circle
                                cx={before[hover]![0]}
                                cy={before[hover]![1]}
                                r="3.5"
                                fill="var(--card)"
                                stroke="var(--vz-prev)"
                                strokeWidth="2"
                            />
                        )}
                        <circle
                            cx={cur[hover]![0]}
                            cy={cur[hover]![1]}
                            r="5"
                            fill="var(--vz-c1)"
                            stroke="var(--card)"
                            strokeWidth="2"
                        />
                    </g>
                )}
            </svg>

            {/* กล่องบอกยอดตอนชี้ (ข้อความใช้สีตัวอักษรปกติ ไม่ใช้สีเส้น) */}
            {h && hover !== null && (
                <div
                    role="status"
                    className="pointer-events-none absolute top-1 z-10 min-w-36 rounded-xl border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg"
                    style={{
                        left: Math.min(Math.max(x(hover) - 72, 0), W - 150),
                    }}
                >
                    <p className="font-medium">{shortDate(h.date)}</p>
                    <p className="mt-1 flex items-center gap-1.5">
                        <span className="h-0.5 w-3 rounded-full bg-primary" aria-hidden="true" />
                        <span className="flex-1">ยอดขาย</span>
                        <b className="tabular-nums">{money(h.sales_satang)}</b>
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="w-3" aria-hidden="true" />
                        <span className="flex-1">ออเดอร์</span>
                        <span className="tabular-nums">{h.orders}</span>
                    </p>
                    {hp && (
                        <p className="flex items-center gap-1.5 text-muted-foreground">
                            <span
                                className="h-0 w-3 border-t-2 border-dotted border-muted-foreground"
                                aria-hidden="true"
                            />
                            <span className="flex-1">ช่วงก่อน ({shortDate(hp.date)})</span>
                            <span className="tabular-nums">{money(hp.sales_satang)}</span>
                        </p>
                    )}
                </div>
            )}

            {/* ตารางสำหรับโปรแกรมอ่านหน้าจอ · ซ่อนที่ div เพราะ table ไม่ยอมหดความสูง ทำให้ท้ายหน้ามีพื้นที่ว่าง */}
            <div className="sr-only">
                <table>
                    <caption>ยอดขายรายวัน</caption>
                    <thead>
                        <tr>
                            <th scope="col">วันที่</th>
                            <th scope="col">ยอดขาย</th>
                            <th scope="col">ออเดอร์</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((d) => (
                            <tr key={d.date}>
                                <td>{shortDate(d.date)}</td>
                                <td>{money(d.sales_satang)}</td>
                                <td>{d.orders}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/** คำอธิบายเส้น (วางมุมขวาบนของการ์ด) */
export function TrendLegend() {
    return (
        <span className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full bg-primary" aria-hidden="true" />
                ช่วงนี้
            </span>
            <span className="flex items-center gap-1.5">
                <span className="w-4 border-t-2 border-dashed border-muted-foreground/70" aria-hidden="true" />
                ช่วงก่อนหน้า
            </span>
        </span>
    );
}
