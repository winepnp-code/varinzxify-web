import type { Metadata } from "next";

import { ReferralLink } from "@/components/features/account/referral-link";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { accountApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { demoMode } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";
import { REFERRAL_STATUS } from "@/lib/referral-status";
import { formatTHB } from "@/lib/validators/money";

export const metadata: Metadata = { title: "ชวนเพื่อน", robots: { index: false } };

const day = (d: string) => new Date(d).toLocaleDateString("th-TH", { dateStyle: "medium" });

/**
 * ชวนเพื่อนได้เครดิต: ลิงก์ของฉัน → เงื่อนไข → โบนัสของฉัน (ถ้าสมัครผ่านลิงก์เพื่อน) → เพื่อนที่ชวน
 * API GET /me/referrals (varinzxify-api/src/modules/referrals) · ไม่แสดงยอดซื้อของเพื่อน
 */
export default async function ReferralsPage() {
    await requireFeature("referrals");
    await requireActor("/account/referrals");
    if (demoMode) return <EmptyState title="โหมดตัวอย่าง" hint="ตั้งค่า Supabase เพื่อดูข้อมูลจริง" />;
    const { code, offer, friends, earned_satang, bonus } = await accountApi.referrals();
    const counted = bonus ? bonus.ready_satang + bonus.waiting_satang : 0;
    const goal = offer.min_spend_baht * 100;

    return (
        <div className="flex flex-col gap-6">
            <header className="space-y-1">
                <h1 className="text-3xl">ชวนเพื่อน</h1>
                <p className="text-muted-foreground">
                    คุณได้ {offer.referrer_baht} บาท
                    {offer.friend_baht > 0 && ` เพื่อนได้ ${offer.friend_baht} บาท`} เมื่อเพื่อนซื้อครบ{" "}
                    {offer.min_spend_baht.toLocaleString("th-TH")} บาท
                </p>
            </header>

            <section aria-label="ลิงก์ของฉัน" className="rounded-2xl border border-border bg-card p-4 text-sm shadow-sm">
                <ReferralLink code={code} />
                <p className="mt-2 text-xs text-muted-foreground">ลิงก์นี้เป็นของบัญชีคุณเท่านั้น ไม่ซ้ำกับคนอื่น</p>
            </section>

            {bonus && (
                <section aria-labelledby="bonus" className="space-y-3 rounded-2xl bg-pastel-mint p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 id="bonus" className="text-lg">
                            เครดิตสมาชิกใหม่ของคุณ
                        </h2>
                        <Badge tone={REFERRAL_STATUS[bonus.status].tone}>{REFERRAL_STATUS[bonus.status].label}</Badge>
                    </div>
                    {bonus.status === "paid" ? (
                        <p className="text-sm">ได้รับ {formatTHB(bonus.reward_satang)} เข้ากระเป๋าเงินแล้ว</p>
                    ) : bonus.status === "stars" ? null : (
                        <>
                            <div
                                role="progressbar"
                                aria-label="ยอดซื้อที่นับได้"
                                aria-valuemin={0}
                                aria-valuemax={offer.min_spend_baht}
                                aria-valuenow={Math.min(counted, goal) / 100}
                                className="h-2.5 overflow-hidden rounded-full bg-card"
                            >
                                <div
                                    className="h-full rounded-full bg-primary"
                                    style={{ width: `${Math.min(100, (counted / goal) * 100)}%` }}
                                />
                            </div>
                            <p className="text-sm">
                                ยอดที่นับได้ {formatTHB(counted)} จาก {formatTHB(goal)}
                                {bonus.waiting_satang > 0 && ` (รอครบ ${offer.hold_days} วัน ${formatTHB(bonus.waiting_satang)})`}
                            </p>
                        </>
                    )}
                </section>
            )}

            <section aria-labelledby="friends" className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="friends" className="text-xl">
                        เพื่อนที่ชวน {friends.length > 0 && `${friends.length} คน`}
                    </h2>
                    {earned_satang > 0 && (
                        <p className="text-sm text-success">ได้เครดิตแล้ว {formatTHB(earned_satang)}</p>
                    )}
                </div>
                {friends.length ? (
                    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
                        {friends.map((f) => (
                            <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                                <span className="min-w-0">
                                    <span className="block truncate font-medium">{f.name}</span>
                                    <span className="text-xs text-muted-foreground">สมัครเมื่อ {day(f.created_at)}</span>
                                </span>
                                <span className="flex shrink-0 flex-col items-end gap-1">
                                    <Badge tone={REFERRAL_STATUS[f.status].tone}>{REFERRAL_STATUS[f.status].label}</Badge>
                                    {f.reward_satang > 0 && (
                                        <b className="text-success">+{formatTHB(f.reward_satang)}</b>
                                    )}
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="rounded-2xl bg-muted/50 p-5 text-sm text-muted-foreground">
                        ยังไม่มีเพื่อนสมัครผ่านลิงก์ของคุณ คัดลอกลิงก์ด้านบนส่งให้เพื่อนได้เลย
                    </p>
                )}
            </section>

            <section aria-labelledby="rules" className="space-y-2 text-sm">
                <h2 id="rules" className="text-xl">
                    เงื่อนไข
                </h2>
                <ul className="list-disc space-y-1 ps-5 text-muted-foreground">
                    <li>เพื่อนต้องสมัครบัญชีใหม่ผ่านลิงก์ของคุณ สมัครอย่างเดียวยังไม่ได้เครดิต</li>
                    <li>
                        นับยอดที่จ่ายจริงของสินค้าที่ร่วมรายการ หลังได้รับสินค้าแล้ว {offer.hold_days} วัน
                        บางสินค้าราคาส่งไม่ร่วมรายการ
                    </li>
                    <li>ออเดอร์ที่ยกเลิกหรือคืนเงิน การเติมเงินเข้ากระเป๋า และการสมัคร VIP ไม่นับ</li>
                    <li>
                        เพื่อน 1 คนได้เครดิตครั้งเดียว และคุณรับได้ไม่เกิน {offer.max_per_month} คนต่อเดือน
                        ที่เกินจะได้ในเดือนถัดไป
                    </li>
                    <li>เครดิตเข้ากระเป๋าเงินวันละรอบ ใช้ซื้อสินค้าในเว็บ</li>
                </ul>
            </section>
        </div>
    );
}
