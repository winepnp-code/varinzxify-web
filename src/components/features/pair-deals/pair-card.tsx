import { Plus } from "lucide-react";
import Link from "next/link";

import { CardClock } from "@/components/features/home/deal-rail";
import { formatTHB } from "@/lib/validators/money";
import type { pairDealApi } from "@/lib/api/endpoints";

import PairBuy from "./pair-buy";
import styles from "./pair-card.module.css";
import { PairTile } from "./pair-tile";

export type PairOffer = Awaited<ReturnType<typeof pairDealApi.list>>[number];

/**
 * การ์ดซื้อคู่ ← pair-section.tsx · สร้างจากรูปของ 2 แอปเอง เจ้าของร้านไม่ต้องทำภาพโปรทีละคู่
 *   ราคาเป็นของคนที่ล็อกอิน (ปลีก / ตัวแทน / VIP) และตรงกับยอดที่ตัดจริง ← API /pair-deals
 */
export function PairCard({ deal, balance, loggedIn }: { deal: PairOffer; balance: number | null; loggedIn: boolean }) {
    const soldOut = deal.available < 1;
    return (
        <article className="@container flex h-full flex-col gap-3 rounded-3xl border-[1.5px] border-primary/35 bg-card p-2.5 shadow-sm">
            <div className={styles.stage}>
                <span className={styles.slash} aria-hidden="true" />
                {deal.apps.map((app) => (
                    <Link
                        key={app.variant_id}
                        href={`/products/${app.slug}`}
                        prefetch={false}
                        className={`${styles.side} outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring`}
                    >
                        <PairTile app={app} className={styles.tile} />
                        <span className="w-full">
                            <b className="line-clamp-2 text-sm font-semibold leading-snug">{app.product_name}</b>
                            <span className="line-clamp-1 text-xs text-white/85">{app.variant_name}</span>
                        </span>
                    </Link>
                ))}
                <span className={styles.plus} aria-hidden="true">
                    <Plus className="size-6" strokeWidth={3.5} />
                </span>
            </div>
            <div className="flex flex-1 flex-col gap-3 px-1.5 pb-1.5">
                {(deal.name || deal.ends_at) && (
                    <p className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
                        {deal.name && <b className="font-medium">{deal.name}</b>}
                        {deal.ends_at && <CardClock endsAt={deal.ends_at} />}
                    </p>
                )}
                <div className="mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
                    <p className="flex flex-col">
                        <span className="text-xs text-muted-foreground">
                            {deal.tier === "reseller" ? "ราคาตัวแทน" : "ซื้อแยก"}{" "}
                            <s className="tabular-nums">{formatTHB(deal.base_satang)}</s>
                        </span>
                        <span className="flex flex-wrap items-center gap-2">
                            <b className="text-2xl font-bold tabular-nums text-primary">{formatTHB(deal.price_satang)}</b>
                            <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-semibold text-success">
                                ลด {formatTHB(deal.off_satang)}
                            </span>
                        </span>
                    </p>
                    <PairBuy deal={deal} balance={balance} loggedIn={loggedIn} soldOut={soldOut} />
                </div>
            </div>
        </article>
    );
}
