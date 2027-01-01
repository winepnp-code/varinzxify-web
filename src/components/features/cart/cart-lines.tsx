"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useOptimistic, useTransition } from "react";

import { updateCartItem } from "@/app/actions/shop";
import { toast } from "@/components/ui/overlay";
import { playerRef } from "@/lib/player-ref";
import { formatTHB } from "@/lib/validators/money";

export interface Line {
    image?: string;
    id: string;
    quantity: number;
    player_uid: string;
    player_server: string;
    /** อัปเกรดสิทธิ์ฟอนต์: เลขใบเดิม (ราคาบรรทัดนี้ = ส่วนต่าง · cart.service ฝั่ง API) */
    upgrade_from?: string | null;
    quantityLimit: number;
    name: string;
    slug: string;
    variant: string;
    unit_price_satang: number;
    unavailable: boolean;
}

export default function CartLines({ lines, compact = false }: { lines: Line[]; compact?: boolean }) {
    const [pending, start] = useTransition();
    const [optimistic, setQty] = useOptimistic(lines, (state, { id, quantity }: { id: string; quantity: number }) =>
        state.flatMap((l) => (l.id !== id ? [l] : quantity === 0 ? [] : [{ ...l, quantity }])),
    );

    const change = (id: string, quantity: number) =>
        start(async () => {
            setQty({ id, quantity });
            const result = await updateCartItem({ item_id: id, quantity });
            if (!result.ok) toast.error(result.message);
        });

    return (
        <>
            <ul
                className={
                    compact
                        ? "flex flex-col gap-2"
                        : "flex flex-col divide-y divide-border rounded-xl border border-border bg-card"
                }
                aria-busy={pending}
            >
                {optimistic.map((l) => {
                    const name = (
                        <Link href={`/products/${l.slug}`} className="font-medium hover:underline">
                            {l.name}
                        </Link>
                    );
                    return (
                        <li
                            key={l.id}
                            className={
                                compact
                                    ? "flex items-center gap-2.5 rounded-[1.25rem] border border-border bg-card p-3 shadow-sm"
                                    : "flex flex-wrap items-center gap-4 p-4"
                            }
                        >
                            {compact && l.image && (
                                <Image
                                    src={l.image}
                                    width={40}
                                    height={40}
                                    alt=""
                                    className="size-10 shrink-0 rounded-xl object-cover"
                                />
                            )}
                            <div className="min-w-0 flex-1">
                                {compact ? <Dialog.Close asChild>{name}</Dialog.Close> : name}
                                <p className="text-sm text-muted-foreground">
                                    {l.variant}
                                    {playerRef(l.player_uid) && ` · ${playerRef(l.player_uid)}`}
                                    {l.player_server && ` · เซิร์ฟเวอร์ ${l.player_server}`}
                                    {l.upgrade_from && ` · อัปเกรดจากใบ ${l.upgrade_from}`}
                                </p>
                                {compact && (
                                    <p className="text-sm text-primary">
                                        {formatTHB(l.unit_price_satang * l.quantity)}
                                    </p>
                                )}
                                {l.unavailable && <p className="text-sm text-destructive">แพ็กเกจนี้ปิดขายแล้ว กรุณาลบออก</p>}
                            </div>
                            <div className="flex shrink-0 items-center gap-1 rounded-full border border-border p-1">
                                <button
                                    type="button"
                                    className={
                                        compact
                                            ? "grid size-7 place-items-center rounded-full bg-primary/10 text-primary"
                                            : "grid size-10 place-items-center rounded-full hover:bg-muted"
                                    }
                                    disabled={pending}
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
                                    className={
                                        compact
                                            ? "grid size-7 place-items-center rounded-full bg-primary/15 text-primary disabled:opacity-40"
                                            : "grid size-10 place-items-center rounded-full hover:bg-muted disabled:opacity-40"
                                    }
                                    aria-label={`เพิ่มจำนวน ${l.name}`}
                                    disabled={pending || l.unavailable || l.quantity >= l.quantityLimit}
                                    onClick={() => change(l.id, l.quantity + 1)}
                                >
                                    <Plus className="size-4" aria-hidden="true" />
                                </button>
                            </div>
                            {!compact && (
                                <>
                                    <b className="w-24 text-right tabular-nums">
                                        {formatTHB(l.unit_price_satang * l.quantity)}
                                    </b>
                                    <button
                                        type="button"
                                        className="grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
                                        aria-label={`ลบ ${l.name}`}
                                        disabled={pending}
                                        onClick={() => change(l.id, 0)}
                                    >
                                        <Trash2 className="size-4" aria-hidden="true" />
                                    </button>
                                </>
                            )}
                        </li>
                    );
                })}
            </ul>
        </>
    );
}
