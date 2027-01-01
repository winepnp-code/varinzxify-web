import type { Metadata } from "next";

import RedeemButton from "@/components/features/rewards/redeem-button";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { accountApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { demoMode, getContent } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "แลกของรางวัล", robots: { index: false } };

export default async function RedeemPage() {
    await requireFeature("rewards");
    await requireActor("/rewards/redeem");
    const [{ rewards }, card] = await Promise.all([getContent(), demoMode ? null : accountApi.starCard()]);
    const stars = card?.stars ?? 0;

    return (
        <div className="container-page max-w-4xl pb-10">
            <PageTitle title="แลกของรางวัล" subtitle={`ดาวของคุณ ${stars} ดวง`} />
            {rewards.length ? (
                <ul className="grid gap-3 sm:grid-cols-2">
                    {rewards.map((r) => (
                        <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
                            <p className="font-display text-lg">{r.name}</p>
                            {r.description && <p className="text-sm text-muted-foreground">{r.description}</p>}
                            <div className="mt-auto flex items-center justify-between gap-3">
                                <span className="text-sm">
                                    <b className="text-primary">{r.stars_cost}</b> ดาว
                                    {r.stock !== null && (
                                        <span className="text-muted-foreground"> · เหลือ {r.stock}</span>
                                    )}
                                </span>
                                <RedeemButton rewardId={r.id} disabled={stars < r.stars_cost || r.stock === 0} />
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <EmptyState title="ยังไม่มีของรางวัล" hint="ใช้ดาวเป็นส่วนลดที่หน้าชำระเงินได้เลย 1 ดาว ลด 1 บาท" />
            )}
        </div>
    );
}
