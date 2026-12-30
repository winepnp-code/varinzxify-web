import { Check, Crown } from "lucide-react";
import type { Metadata } from "next";

import BuyMembership from "@/components/features/account/buy-membership";
import { PageTitle } from "@/components/ui/states";
import { getActor } from "@/lib/auth";
import { getContent, getSettings } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";
import { formatTHB } from "@/lib/validators";
import { VIP_AGENT, VIP_RETAIL, VIP_SCOPE, vipExcept } from "@/lib/vip";

export const metadata: Metadata = { title: "สมัครสมาชิก VIP", alternates: { canonical: "/membership" } };

export default async function MembershipPage() {
    await requireFeature("membership");
    const [{ plans }, actor, settings] = await Promise.all([getContent(), getActor(), getSettings()]);
    const agent = actor?.roles.includes("reseller") ?? false; // ตัวแทนสมัครไม่ได้ (API กันซ้ำ)
    const methods = (["promptpay", "truemoney", "bank_transfer"] as const).filter((m) => settings.payment_info[m]);
    return (
        <div className="container-page pb-10">
            <PageTitle title="สมาชิก VIP" subtitle="ส่วนลดอัตโนมัติ ดาวคูณพิเศษ และสิทธิ์เฉพาะสมาชิก" />
            <p className="mb-5 text-sm text-muted-foreground">
                {VIP_SCOPE} · {vipExcept(settings)} · {agent ? VIP_AGENT : VIP_RETAIL}
            </p>
            <ul className="grid gap-4 md:grid-cols-3">
                {plans.map((p) => {
                    const vip = p.price_satang > 0;
                    return (
                        <li
                            key={p.code}
                            className={
                                vip
                                    ? "flex flex-col gap-4 rounded-[1.75rem] bg-foreground p-6 text-background"
                                    : "flex flex-col gap-4 rounded-[1.75rem] border border-border bg-card p-6"
                            }
                        >
                            <p className="flex items-center gap-2 font-display text-xl">
                                {vip && <Crown className="size-5" aria-hidden="true" />}
                                {p.name}
                            </p>
                            <p className="text-3xl font-semibold">
                                {vip ? formatTHB(p.price_satang) : "ฟรี"}
                                {vip && (
                                    <span className="text-sm font-normal opacity-70">
                                        {" "}
                                        / {p.duration_days === 365 ? "ปี" : `${p.duration_days} วัน`}
                                    </span>
                                )}
                            </p>
                            <ul className="flex flex-col gap-2 text-sm">
                                {p.perks.map((perk) => (
                                    <li key={perk} className="flex gap-2">
                                        <Check className="size-4 shrink-0" aria-hidden="true" />
                                        {perk}
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-auto">
                                {vip && agent ? (
                                    <p className="text-sm opacity-70">{VIP_RETAIL}</p>
                                ) : vip ? (
                                    <BuyMembership planCode={p.code} loggedIn={Boolean(actor)} methods={[...methods]} />
                                ) : (
                                    <p className="text-sm text-muted-foreground">สมัครสมาชิกฟรีเพื่อเริ่มสะสมดาว</p>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
