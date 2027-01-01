"use client";

import Link from "next/link";
import { useState } from "react";

import { emailReceipt } from "@/app/actions/account";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators/money";

type Receipt = {
    id: string;
    source: "order" | "topup" | "gateway";
    receipt_no: string;
    amount_satang: number;
    created_at: string;
    email: string;
    label: string;
    kind: "receipt" | "abbreviated";
    /** ออกใบกำกับเต็มรูปแทนแล้ว */
    replaced_by: { id: string; invoice_no: string } | null;
};

export function ReceiptList({ items }: { items: Receipt[] }) {
    const [sending, setSending] = useState<string | null>(null);

    async function send(item: Receipt) {
        setSending(item.id);
        const result = await emailReceipt(item.source, item.id);
        setSending(null);
        toast.result(result, "ส่งใบเสร็จไปยังอีเมลแล้ว");
    }

    if (!items.length)
        return <EmptyState title="ยังไม่มีใบเสร็จ" action={{ href: "/products", label: "เลือกซื้อสินค้า" }} />;

    return (
        <ul className="flex flex-col gap-3">
            {items.map((item) => (
                <li
                    key={`${item.source}:${item.id}`}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <p className="font-medium">{item.label}</p>
                            <p className="text-sm text-muted-foreground">เลขที่ {item.receipt_no}</p>
                        </div>
                        <Badge tone={item.replaced_by ? "neutral" : "mint"}>
                            {item.replaced_by
                                ? "แทนด้วยใบเต็มรูปแล้ว"
                                : item.kind === "abbreviated"
                                  ? "ใบกำกับภาษีอย่างย่อ"
                                  : "ใบเสร็จรับเงิน"}
                        </Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">
                            {new Date(item.created_at).toLocaleString("th-TH", {
                                timeZone: "Asia/Bangkok",
                                dateStyle: "medium",
                                timeStyle: "short",
                            })}
                        </span>
                        <b>{formatTHB(item.amount_satang)}</b>
                    </div>
                    {item.replaced_by ? (
                        <Link
                            href={`/account/tax-invoices/${item.replaced_by.id}`}
                            className="text-sm text-primary hover:underline"
                        >
                            ดูใบกำกับภาษีเลขที่ {item.replaced_by.invoice_no}
                        </Link>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm">
                                <Link href={`/account/receipts/${item.source}/${encodeURIComponent(item.id)}`}>
                                    ดูใบเสร็จ
                                </Link>
                            </Button>
                            <Button asChild size="sm" variant="soft">
                                <a href={`/account/receipts/${item.source}/${encodeURIComponent(item.id)}/pdf`}>
                                    ดาวน์โหลด PDF
                                </a>
                            </Button>
                            <Button
                                size="sm"
                                variant="soft"
                                loading={sending === item.id}
                                disabled={!item.email || sending !== null}
                                onClick={() => send(item)}
                            >
                                ส่งเข้าอีเมล
                            </Button>
                            <span className="self-center text-xs text-muted-foreground">
                                {item.email || "ยังไม่มีอีเมลในบัญชี"}
                            </span>
                        </div>
                    )}
                </li>
            ))}
        </ul>
    );
}
