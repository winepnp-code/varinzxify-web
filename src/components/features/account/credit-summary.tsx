import { formatTHB } from "@/lib/validators/money";

export type CreditQuote = { amount_satang: number; fee_bps: number; fee_satang: number; net_satang: number };

export function CreditSummary({ quote }: { quote: CreditQuote }) {
    return (
        <dl className="grid gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm tabular-nums">
            <div className="flex justify-between gap-3"><dt>ยอดชำระ</dt><dd>{formatTHB(quote.amount_satang)}</dd></div>
            <div className="flex justify-between gap-3 text-muted-foreground"><dt>ค่าธรรมเนียม ({quote.fee_bps / 100}%)</dt><dd>{formatTHB(quote.fee_satang)}</dd></div>
            <div className="flex justify-between gap-3 border-t border-border pt-2 font-semibold"><dt>เครดิตสุทธิ</dt><dd>{formatTHB(quote.net_satang)}</dd></div>
        </dl>
    );
}
