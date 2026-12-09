"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";

import { updateCartItem } from "@/app/actions/shop";
import { formatTHB } from "@/lib/validators";

interface Line {
    id: string;
    quantity: number;
    player_uid: string;
    player_server: string;
    quantityLimit: number;
    name: string;
    slug: string;
    variant: string;
    unit_price_satang: number;
    unavailable: boolean;
}

export default function CartLines({ lines }: { lines: Line[] }) {
    const [pending, start] = useTransition();
    const [optimistic, setQty] = useOptimistic(lines, (state, { id, quantity }: { id: string; quantity: number }) =>
        state.flatMap((l) => (l.id !== id ? [l] : quantity === 0 ? [] : [{ ...l, quantity }])),
    );

    const change = (id: string, quantity: number) =>
        start(async () => {
            setQty({ id, quantity });
            await updateCartItem({ item_id: id, quantity });
        });

    return (
        <ul
            className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card"
            aria-busy={pending}
        >
            {optimistic.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-4 p-4">
                    <div className="min-w-0 flex-1">
                        <Link href={`/products/${l.slug}`} className="font-medium hover:underline">
                            {l.name}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                            {l.variant}
                            {l.player_uid && ` · UID ${l.player_uid}`}
                            {l.player_server && ` · เซิร์ฟเวอร์ ${l.player_server}`}
                        </p>
                        {l.unavailable && <p className="text-sm text-destructive">แพ็กเกจนี้ปิดขายแล้ว กรุณาลบออก</p>}
                    </div>
                    <div className="flex items-center gap-1 rounded-full border border-border">
                        <button
                            type="button"
                            className="grid size-10 place-items-center rounded-full hover:bg-muted"
                            aria-label={`ลดจำนวน ${l.name}`}
                            onClick={() => change(l.id, l.quantity - 1)}
                        >
                            <Minus className="size-4" aria-hidden="true" />
                        </button>
                        <span className="w-6 text-center tabular-nums" aria-live="polite">
                            {l.quantity}
                        </span>
                        <button
                            type="button"
                            className="grid size-10 place-items-center rounded-full hover:bg-muted disabled:opacity-40"
                            aria-label={`เพิ่มจำนวน ${l.name}`}
                            disabled={l.quantity >= l.quantityLimit}
                            onClick={() => change(l.id, l.quantity + 1)}
                        >
                            <Plus className="size-4" aria-hidden="true" />
                        </button>
                    </div>
                    <b className="w-24 text-right tabular-nums">{formatTHB(l.unit_price_satang * l.quantity)}</b>
                    <button
                        type="button"
                        className="grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
                        aria-label={`ลบ ${l.name}`}
                        onClick={() => change(l.id, 0)}
                    >
                        <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                </li>
            ))}
        </ul>
    );
}
