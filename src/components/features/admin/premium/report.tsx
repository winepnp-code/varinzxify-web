import { formatTHB } from "@/lib/validators/money";
import { cn } from "@/lib/utils";

/** รายงาน ← API GET /admin/premium/report (premium/premium.ops.ts buildReport) — ตัวเลขเป็นสตางค์ */
export interface ReportData {
    from: string;
    to: string;
    totals: {
        orders: number;
        units: number;
        renewals: number;
        revenue_satang: number;
        cost_satang: number;
        profit_satang: number;
        refunded_satang: number;
    };
    receipts: {
        receipt_id: string;
        variant_id: string;
        name: string;
        received_at: string;
        source: string | null;
        cost_satang: number;
        units: number;
        sold: number;
        available: number;
        replaced: number;
        revenue_satang: number;
        renew_revenue_satang: number;
        profit_satang: number;
    }[];
}

const thaiDate = (d: string) =>
    new Date(`${d}T00:00:00+07:00`).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium" });

/**
 * แท็บ «รายงาน» ของ /admin/premium: ยอดขายช่วงที่เลือก + ต้นทุน/กำไรตามรอบรับเข้า
 * เลือกช่วงด้วยฟอร์ม GET (URL แชร์ได้) · ส่งรายงานทางอีเมล/Telegram ตั้งที่ /admin/settings/premium_ops
 */
export default function PremiumReport({ data }: { data: ReportData }) {
    const t = data.totals;
    const tiles = [
        { label: "คำสั่งซื้อ", value: t.orders.toLocaleString("th-TH") },
        { label: "ขายใหม่ (ชิ้น)", value: t.units.toLocaleString("th-TH") },
        { label: "ต่ออายุ", value: t.renewals.toLocaleString("th-TH") },
        { label: "รายได้", value: formatTHB(t.revenue_satang) },
        { label: "ต้นทุนตามราคาทุนแพ็กเกจ", value: formatTHB(t.cost_satang) },
        { label: "กำไรขั้นต้น", value: formatTHB(t.profit_satang), tone: t.profit_satang >= 0 ? "good" : "bad" },
        { label: "คืนเงิน", value: formatTHB(t.refunded_satang) },
    ];
    return (
        <div className="flex flex-col gap-5">
            <form className="flex flex-wrap items-end gap-2 text-sm">
                <input type="hidden" name="tab" value="report" />
                <label className="flex flex-col gap-1">
                    ตั้งแต่
                    <input
                        type="date"
                        name="from"
                        defaultValue={data.from}
                        className="h-10 rounded-xl border border-input bg-card px-3"
                    />
                </label>
                <label className="flex flex-col gap-1">
                    ถึง
                    <input
                        type="date"
                        name="to"
                        defaultValue={data.to}
                        className="h-10 rounded-xl border border-input bg-card px-3"
                    />
                </label>
                <button type="submit" className="h-10 rounded-full bg-secondary px-5">
                    ดูรายงาน
                </button>
                <span className="text-muted-foreground">
                    {thaiDate(data.from)} – {thaiDate(data.to)} (เวลาไทย)
                </span>
            </form>

            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {tiles.map((x) => (
                    <li key={x.label} className="rounded-2xl border border-border bg-card shadow-sm p-3">
                        <p className="text-xs text-muted-foreground">{x.label}</p>
                        <p
                            className={cn(
                                "mt-1 font-semibold tabular-nums",
                                x.tone === "good" && "text-success",
                                x.tone === "bad" && "text-destructive",
                            )}
                        >
                            {x.value}
                        </p>
                    </li>
                ))}
            </ul>

            <section className="flex flex-col gap-2">
                <h2 className="font-medium">ต้นทุนและกำไรตามรอบรับเข้า</h2>
                <p className="text-xs text-muted-foreground">
                    รอบที่รับเข้าในช่วงนี้ · รายได้นับจากจอที่ขายจากรอบนั้นทั้งหมด (หักส่วนลดแล้ว) + การต่ออายุจอเหล่านั้น · จอที่ส่งแทนเคลมไม่นับรายได้ซ้ำ
                </p>
                {data.receipts.length === 0 ? (
                    <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">ไม่มีรอบรับเข้าในช่วงนี้</p>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm max-md:overflow-visible max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:shadow-none">
                        {/* มือถือ: แต่ละรอบรับเข้าเป็นการ์ด (vz-card-table ใน styles/globals.css) */}
                        <table className="vz-card-table w-full min-w-[760px] text-sm">
                            <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                                <tr>
                                    <th className="p-3">รับเข้า</th>
                                    <th className="p-3">แพ็กเกจ</th>
                                    <th className="p-3 text-right">ทุนรอบ</th>
                                    <th className="p-3 text-right">ขาย/ทั้งหมด</th>
                                    <th className="p-3 text-right">พร้อมขาย</th>
                                    <th className="p-3 text-right">รายได้</th>
                                    <th className="p-3 text-right">ต่ออายุ</th>
                                    <th className="p-3 text-right">กำไร</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {data.receipts.map((r) => (
                                    <tr key={r.receipt_id}>
                                        <td className="p-3">
                                            {thaiDate(r.received_at)}
                                            {r.source && <span className="block text-xs text-muted-foreground">{r.source}</span>}
                                        </td>
                                        <td className="p-3" data-label="แพ็กเกจ">{r.name}</td>
                                        <td className="p-3 text-right tabular-nums" data-label="ทุนรอบ">{formatTHB(r.cost_satang)}</td>
                                        <td className="p-3 text-right tabular-nums" data-label="ขาย/ทั้งหมด">
                                            {r.sold}/{r.units}
                                            {r.replaced > 0 && (
                                                <span className="block text-xs text-muted-foreground">ส่งแทนเคลม {r.replaced}</span>
                                            )}
                                        </td>
                                        <td className="p-3 text-right tabular-nums" data-label="พร้อมขาย">{r.available}</td>
                                        <td className="p-3 text-right tabular-nums" data-label="รายได้">{formatTHB(r.revenue_satang)}</td>
                                        <td className="p-3 text-right tabular-nums" data-label="ต่ออายุ">{formatTHB(r.renew_revenue_satang)}</td>
                                        <td
                                            data-label="กำไร"
                                            className={cn(
                                                "p-3 text-right font-medium tabular-nums",
                                                r.profit_satang >= 0 ? "text-success" : "text-destructive",
                                            )}
                                        >
                                            {formatTHB(r.profit_satang)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
