import { formatTHB } from "@/lib/validators";

/** กราฟแท่งยอดขายรายวัน — SVG ล้วน ไม่ต้องโหลดไลบรารีกราฟ (เบา, render ฝั่งเซิร์ฟเวอร์) */
export default function SalesChart({ data }: { data: { date: string; sales_satang: number }[] }) {
    if (!data.length) return <p className="text-sm text-muted-foreground">ยังไม่มียอดขายในช่วงนี้</p>;
    const max = Math.max(...data.map((d) => d.sales_satang), 1);
    const W = 560,
        H = 200,
        gap = 6,
        bw = (W - gap * (data.length - 1)) / data.length;
    return (
        <figure>
            <svg viewBox={`0 0 ${W} ${H + 24}`} role="img" aria-label="ยอดขายรายวัน" className="h-auto w-full">
                {data.map((d, i) => {
                    const h = Math.max(2, (d.sales_satang / max) * H);
                    const x = i * (bw + gap);
                    return (
                        <g key={d.date}>
                            <rect x={x} y={H - h} width={bw} height={h} rx={6} className="fill-primary/80">
                                <title>{`${d.date}: ${formatTHB(d.sales_satang)}`}</title>
                            </rect>
                            <text
                                x={x + bw / 2}
                                y={H + 16}
                                textAnchor="middle"
                                className="fill-muted-foreground text-[10px]"
                            >
                                {d.date.slice(8)}
                            </text>
                        </g>
                    );
                })}
            </svg>
            <figcaption className="sr-only">
                {data.map((d) => `${d.date} ${formatTHB(d.sales_satang)}`).join(", ")}
            </figcaption>
        </figure>
    );
}
