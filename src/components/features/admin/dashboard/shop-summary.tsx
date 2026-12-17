import { ArrowRight, Boxes, Coins, Package, Sparkle, UsersRound, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { adminApi } from "@/lib/api/endpoints";
import { cn } from "@/lib/utils";

import BalanceDialog from "./balance-dialog";
import { money } from "./chart-utils";

type Summary = Awaited<ReturnType<typeof adminApi.dashboardSummary>>;

/** ภาพรวมกระเป๋าเงินและร้าน ใช้วันเดียวกับฐานข้อมูล แยกจากช่วงที่เลือกในกราฟยอดขาย */
export default function ShopSummary({
    summary,
    viewerId,
    canRead,
    canEdit,
    canCheckTopups,
}: {
    summary: Summary;
    viewerId: string;
    canRead: boolean;
    canEdit: boolean;
    canCheckTopups: boolean;
}) {
    const { members, products, in_stock, money: funds, report_day } = summary;
    const counts = [
        { label: "สมาชิกทั้งหมด", value: members, icon: UsersRound, tone: "bg-pastel-pink" },
        { label: "สินค้าทั้งหมด", value: products, icon: Package, tone: "bg-pastel-lavender" },
        { label: "สต็อกพร้อมขาย", value: in_stock, icon: Boxes, tone: "bg-pastel-mint" },
    ];
    const date = new Date(report_day);
    const month = date.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", month: "short" });
    const periods = funds
        ? [
              { label: `วันนี้ · ${date.getUTCDate()} ${month}`, value: funds.today_satang },
              { label: "สัปดาห์นี้", value: funds.week_satang },
              { label: `เดือนนี้ · ${month}`, value: funds.month_satang },
              { label: "สะสมทั้งหมด", value: funds.total_satang },
          ]
        : [];
    const balance = funds ? money(funds.balance_satang) : "";
    const wallet = funds && (
        <>
            <span className="vz-wallet-art" aria-hidden="true">
                <Sparkle className="absolute top-[8%] left-0 size-5 fill-current" />
                <Sparkle className="absolute right-0 bottom-1/4 size-3 fill-current" />
                <Image
                    src="/assistant/chars/pearl.webp"
                    alt=""
                    width={160}
                    height={160}
                    unoptimized
                    className="relative size-full object-contain"
                />
            </span>
            <span className="relative flex items-center gap-2 text-sm font-medium">
                <Wallet className="size-4.5 text-primary" aria-hidden="true" /> ยอดเงินคงเหลือในระบบ
            </span>
            <span
                className="relative font-display font-semibold text-primary tabular-nums"
                style={{ fontSize: `min(2.5rem, ${Math.min(11, 103 / balance.length)}cqi)` }}
            >
                {balance}
            </span>
            {canRead && (
                <span className="relative mt-2 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-sm">
                    ดูรายชื่อ {funds.holders.toLocaleString("th-TH")} บัญชี
                    <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                    />
                </span>
            )}
        </>
    );

    return (
        <section
            aria-label="รายงานภาพรวมร้าน"
            className={cn("grid gap-3", funds && "xl:grid-cols-[minmax(20rem,1fr)_2fr]")}
        >
            {wallet &&
                (canRead ? (
                    <BalanceDialog viewerId={viewerId} canEdit={canEdit}>
                        {wallet}
                    </BalanceDialog>
                ) : (
                    <div className="vz-wallet-summary">{wallet}</div>
                ))}
            <div className="flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                {funds && (
                    <div className="p-4 sm:px-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="flex items-center gap-2 text-base font-semibold">
                                <Coins className="size-5 text-primary" aria-hidden="true" /> ยอดเติมเงินสุทธิ
                            </h2>
                            {canCheckTopups && (
                                <Link
                                    href="/admin/wallet?status=approved"
                                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                >
                                    ดูรายการ <ArrowRight className="size-3.5" aria-hidden="true" />
                                </Link>
                            )}
                        </div>
                        <dl className="mt-3 grid grid-cols-2 gap-y-3 sm:grid-cols-4">
                            {periods.map(({ label, value }, index) => (
                                <div
                                    key={label}
                                    className="min-w-0 border-border even:border-l even:pl-3 sm:not-first:border-l sm:not-first:pl-4"
                                >
                                    <dt className="text-xs text-muted-foreground">{label}</dt>
                                    <dd
                                        className={cn(
                                            "mt-1 font-display text-lg leading-tight font-semibold wrap-anywhere tabular-nums 2xl:text-xl",
                                            index === 0 && "text-primary",
                                        )}
                                    >
                                        {money(value)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                )}
                <dl
                    className={cn(
                        "grid grid-cols-3 gap-2 px-2 py-3 sm:px-5",
                        funds && "border-t border-border bg-muted/30",
                    )}
                >
                    {counts.map(({ label, value, icon: Icon, tone }) => (
                        <div key={label} className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
                            <dt className="flex flex-col items-center gap-1 text-center text-[11px] text-muted-foreground sm:flex-row sm:gap-2 sm:text-xs">
                                <span
                                    className={cn(
                                        "grid size-8 shrink-0 place-items-center rounded-full text-foreground",
                                        tone,
                                    )}
                                >
                                    <Icon className="size-4" aria-hidden="true" />
                                </span>
                                {label}
                            </dt>
                            <dd className="font-display text-base font-semibold wrap-anywhere tabular-nums">
                                {value.toLocaleString("th-TH")}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}
