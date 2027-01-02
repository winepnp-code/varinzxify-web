import type { Metadata } from "next";
import Link from "next/link";

import StarCardView from "@/components/features/rewards/star-card";
import { buttonVariants } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/states";
import { accountApi } from "@/lib/api/endpoints";
import { hasAccessToken } from "@/lib/api/client";
import { getActor } from "@/lib/auth";
import { demoMode, getSettings } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";
import { formatTHB } from "@/lib/validators/money";

export const metadata: Metadata = { title: "สะสมดาว" };

const REASON: Record<string, string> = {
    order: "สั่งซื้อ",
    review: "รีวิว",
    referral: "แนะนำเพื่อน",
    redeem: "แลกรางวัล",
    expire: "ดาวหมดอายุ",
    adjust: "ปรับโดยร้าน",
};

export default async function RewardsPage() {
    await requireFeature("rewards");
    const signedIn = !demoMode && (await hasAccessToken());
    const stars = signedIn ? Promise.all([accountApi.starCard(), accountApi.starHistory(20)]) : null;
    stars?.catch(() => undefined); // เซสชันหมดอายุ = แสดงแบบยังไม่ล็อกอิน
    const [actor, settings] = await Promise.all([getActor(), getSettings()]);
    const [card, history] = (actor && (await stars)) || [null, []];
    const rules = settings.star_rules;

    return (
        <div className="container-page max-w-4xl pb-10">
            <PageTitle
                title="สะสมดาว"
                subtitle={`ทุก ${formatTHB(rules.satang_per_star)} รับ 1 ดาว · รีวิวรับ ${rules.review_stars} ดาว · ชวนเพื่อนรับ ${rules.referral_stars} ดาว`}
            />
            <div className="grid gap-8 lg:grid-cols-2">
                <div className="flex flex-col gap-4">
                    {card ? (
                        <StarCardView
                            storeName={settings.store.name}
                            customerCode={card.customer_code}
                            filled={card.filled}
                            slots={card.slots}
                            toNext={card.to_next_reward}
                        />
                    ) : (
                        <StarCardView
                            storeName={settings.store.name}
                            customerCode="VZX-0000000"
                            filled={0}
                            slots={rules.card_slots}
                            toNext={null}
                            sample
                        />
                    )}
                    {card?.next_expiry && (
                        <p className="rounded-xl bg-pastel-peach p-3 text-center text-sm text-warning">
                            ดาว {card.next_expiry.stars} ดวงจะหมดอายุ{" "}
                            {new Date(card.next_expiry.at).toLocaleDateString("th-TH", { dateStyle: "long" })}
                        </p>
                    )}
                    <Link
                        href={actor ? "/rewards/redeem" : "/login?next=/rewards"}
                        className={buttonVariants({ size: "lg" })}
                    >
                        {actor ? "แลกของรางวัล" : "เข้าสู่ระบบเพื่อดูดาวของฉัน"}
                    </Link>
                </div>
                <section aria-labelledby="history">
                    <h2 id="history" className="mb-3 text-xl">
                        ประวัติดาว
                    </h2>
                    {history.length ? (
                        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                            {history.map((h) => (
                                <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                                    <span>
                                        {REASON[h.reason] ?? h.reason}
                                        <span className="block text-xs text-muted-foreground">
                                            {new Date(h.created_at).toLocaleDateString("th-TH")}
                                        </span>
                                    </span>
                                    <b className={h.delta > 0 ? "text-success" : "text-muted-foreground"}>
                                        {h.delta > 0 ? `+${h.delta}` : h.delta}
                                    </b>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="rounded-xl bg-muted/50 p-5 text-sm text-muted-foreground">
                            ยังไม่มีประวัติ เริ่มสะสมจากการสั่งซื้อครั้งแรก
                        </p>
                    )}
                </section>
            </div>
        </div>
    );
}
