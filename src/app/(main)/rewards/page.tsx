import type { Metadata } from "next";
import Link from "next/link";

import StarCardView from "@/components/features/rewards/star-card";
import { buttonVariants } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/states";
import { accountApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { demoMode, getContent, getSettings } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";
import { formatTHB } from "@/lib/validators/money";

export const metadata: Metadata = { title: "สะสมดาว" };

const REASON: Record<string, string> = {
    order: "สั่งซื้อ",
    review: "รีวิว",
    referral: "แนะนำเพื่อน",
    redeem: "แลกรางวัล",
    purchase: "ซื้อสินค้า",
    use: "ใช้เป็นส่วนลด",
    return: "คืนดาว คำสั่งซื้อไม่สำเร็จ",
    reclaim: "หักคืน จากรายการที่คืนเงิน",
    expire: "ดาวหมดอายุ",
    adjust: "ปรับโดยร้าน",
};

export default async function RewardsPage() {
    await requireFeature("rewards");
    const [actor, settings, { rewards }] = await Promise.all([getActor(), getSettings(), getContent()]);
    const card = actor && !demoMode ? await accountApi.starCard() : null;
    const history = actor && !demoMode ? await accountApi.starHistory(20) : [];
    const rules = settings.star_rules;

    return (
        <div className="container-page max-w-4xl pb-10">
            <PageTitle
                title="สะสมดาว"
                subtitle={`ซื้อสินค้าร่วมรายการครบทุก ${formatTHB(rules.satang_per_star)} รับ 1 ดาว · 1 ดาว ลดได้ 1 บาท`}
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
                            total={card.stars}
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
                    <ul className="list-disc space-y-1 rounded-xl border border-border bg-card p-4 pl-8 text-sm text-muted-foreground">
                        <li>ดาวเข้าบัญชีหลังได้รับสินค้า {rules.hold_days ?? 7} วัน สินค้าบางรายการไม่ร่วมรายการ</li>
                        <li>มีครบ {rules.min_use_stars ?? 10} ดาว กดใช้ที่หน้าชำระเงินได้เลย ใช้พร้อมคูปองไม่ได้</li>
                        {rules.review_stars > 0 && <li>รีวิวสินค้าร่วมรายการ รับ {rules.review_stars} ดาว</li>}
                        {rules.referral_stars > 0 && <li>ชวนเพื่อน รับ {rules.referral_stars} ดาว</li>}
                        <li>ดาวมีอายุ {rules.expire_days} วัน</li>
                    </ul>
                    <Link href={actor ? "/products" : "/login?next=/rewards"} className={buttonVariants({ size: "lg" })}>
                        {actor ? "เลือกซื้อสินค้า" : "เข้าสู่ระบบเพื่อดูดาวของฉัน"}
                    </Link>
                    {actor && rewards.length > 0 && (
                        <Link href="/rewards/redeem" className={buttonVariants({ size: "lg", variant: "outline" })}>
                            แลกของรางวัล
                        </Link>
                    )}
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
