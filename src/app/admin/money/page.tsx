import Link from "next/link";
import { Suspense } from "react";

import WepayBalance, { WepayBalanceLoading } from "@/components/features/admin/dashboard/wepay-balance";
import FeelFreePayCard from "@/components/features/admin/money/feelfreepay-card";
import FluxgateCard from "@/components/features/admin/money/fluxgate-card";
import QrSwitch, { type QrOption } from "@/components/features/admin/money/qr-switch";
import PaymentInfoEditor from "@/components/features/admin/payment-info-editor";
import { AdminHeader } from "@/components/features/admin/ui";
import WepayConnection from "@/components/features/admin/wepay-connection";
import { Skeleton } from "@/components/ui/skeleton";
import { accountApi, adminApi, gameTopupApi, robuxApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import type { CreditRules } from "@api/modules/wallet/credit-rules";

export const metadata = { title: "ศูนย์การเงิน" };

/**
 * ศูนย์การเงิน: ตั้งค่าเรื่องเงินทั้งหมดในหน้าเดียว แต่ละส่วนแสดงตามสิทธิ์ (API ตรวจซ้ำ)
 *   #qr         เลือกผู้ให้บริการ QR เติมเครดิต → money/qr-switch.tsx (settings.manage)
 *   #accounts   ช่องทาง ค่าธรรมเนียม บัญชีรับโอน → payment-info-editor.tsx (settings.manage)
 *   #fluxgate   คีย์ FluxGate → money/fluxgate-card.tsx (settings.manage)
 *   #feelfreepay คีย์ FeelFreePay → money/feelfreepay-card.tsx (payments.manage)
 *   #wepay      ยอดเงินและการเชื่อมต่อ wePAY → wepay-connection.tsx (orders.manage)
 * งานประจำวัน (ตรวจสลิป/อนุมัติเติมเงิน/ใบกำกับภาษี) อยู่ในแท็บข้างกัน ← admin-menu.ts
 */
export default async function AdminMoney() {
    const actor = await requireStaff(["settings.manage", "payments.manage", "orders.manage"]);
    const can = (p: Parameters<typeof actor.permissions.has>[0]) => actor.permissions.has(p);
    const settings = can("settings.manage");
    // ผู้ให้บริการรายใดตอบไม่ได้ ส่วนอื่นของหน้ายังใช้ต่อได้
    const [payment, methods, fluxgate, feelfree] = await Promise.all([
        settings ? adminApi.setting("payment_info") : null,
        settings ? accountApi.topupMethods().catch(() => null) : null,
        settings ? robuxApi.admin().catch(() => null) : null,
        can("payments.manage") ? adminApi.feelFreePay().catch(() => null) : null,
    ]);
    const info = payment as { promptpay?: boolean; wallet_credit?: Partial<CreditRules> } | null;
    const active = info?.wallet_credit?.qr_provider ?? "omise";

    const options: QrOption[] = [
        {
            key: "fluxgate",
            label: "FluxGate",
            hint: "เงินเข้าบัญชีกรุงไทยที่เชื่อมไว้ ยืนยันยอดอัตโนมัติ",
            issues: !fluxgate
                ? ["ตรวจสถานะ FluxGate ไม่ได้"]
                : !fluxgate.configured
                  ? ["ยังไม่ได้ใส่ API Key"]
                  : fluxgate.connected === false
                    ? ["ต่อ FluxGate ไม่ได้ ตรวจคีย์และแพ็กเกจ"]
                    : [],
            anchor: "#fluxgate",
        },
        {
            key: "feelfreepay",
            label: "FeelFreePay",
            hint: "พร้อมเพย์ผ่านบัญชีร้านค้า FeelFreePay",
            issues: feelfree?.wallet_issues ?? [
                can("payments.manage") ? "ตรวจสถานะ FeelFreePay ไม่ได้" : "ให้ผู้ดูแลการชำระเงินตรวจคีย์",
            ],
            anchor: feelfree ? "#feelfreepay" : undefined,
        },
        { key: "omise", label: "Omise", hint: "ใช้คีย์ที่ตั้งไว้บนเซิร์ฟเวอร์ API", issues: [] },
        // โหมดทดสอบ: แสดงเฉพาะเมื่อฐานข้อมูลตั้งไว้แล้ว
        ...(active === "feelfreepay_sandbox"
            ? [{ key: "feelfreepay_sandbox" as const, label: "FeelFreePay UAT", hint: "ทดสอบกับฐานข้อมูลจำลองเท่านั้น", issues: [] }]
            : []),
    ];
    const jumps = [
        ...(settings ? [["#qr", "QR เติมเครดิต"], ["#accounts", "ช่องทางและบัญชี"]] : []),
        ...(fluxgate ? [["#fluxgate", "คีย์ FluxGate"]] : []),
        ...(feelfree ? [["#feelfreepay", "คีย์ FeelFreePay"]] : []),
        ...(can("orders.manage") ? [["#wepay", "wePAY"]] : []),
    ] as [string, string][];

    return (
        <div className="max-w-5xl space-y-5">
            <AdminHeader title="ศูนย์การเงิน" subtitle="QR รับเงิน บัญชีรับโอน คีย์ผู้ให้บริการ และ wePAY อยู่ในหน้านี้ทั้งหมด" />
            <nav aria-label="หัวข้อในศูนย์การเงิน" className="flex flex-wrap gap-2">
                {jumps.map(([href, label]) => (
                    <a key={href} href={href} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm hover:border-primary">
                        {label}
                    </a>
                ))}
            </nav>

            {settings && (
                <>
                    <QrSwitch
                        options={options}
                        active={active}
                        receiver={info?.wallet_credit?.receiver_name ?? ""}
                        promptpay={info?.promptpay === true}
                        ready={methods?.promptpay}
                    />
                    <section id="accounts" aria-labelledby="accounts-title" className="scroll-mt-24">
                        <h2 id="accounts-title" className="mb-3 text-lg font-semibold">ช่องทางและบัญชีรับเงิน</h2>
                        <PaymentInfoEditor value={(payment ?? {}) as never} />
                    </section>
                </>
            )}

            {(fluxgate || feelfree) && (
                <div className="grid items-start gap-5 lg:grid-cols-2">
                    {fluxgate && <FluxgateCard data={fluxgate} owner={actor.roles.includes("super_admin")} />}
                    {feelfree && <FeelFreePayCard gateway={feelfree} />}
                </div>
            )}

            {can("orders.manage") && (
                <section id="wepay" aria-labelledby="wepay-title" className="scroll-mt-24 space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 id="wepay-title" className="text-lg font-semibold">wePAY (เงินทุนเติมเกม · มือถือ · บัตร)</h2>
                        <Link href="/admin/game-topup" className="text-sm text-primary hover:underline">เกมและราคา wePAY →</Link>
                    </div>
                    <Suspense fallback={<WepayBalanceLoading />}>
                        <WepayBalance
                            href={settings ? "/admin/settings/game_topup" : "/admin/game-delivery"}
                            label={settings ? "ตั้งแจ้งเตือนยอดต่ำ" : "คิวเติมเกม"}
                        />
                    </Suspense>
                    <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
                        <WepaySection />
                    </Suspense>
                </section>
            )}
        </div>
    );
}

/** โหลดแยก เพราะต้องตรวจ IP ขาออก อาจช้า ไม่ให้หน่วงส่วนอื่น */
async function WepaySection() {
    const connection = await gameTopupApi.connection().catch(() => null);
    return connection ? (
        <WepayConnection c={connection} />
    ) : (
        <p role="alert" className="rounded-2xl border border-border bg-card p-4 text-sm text-destructive">
            โหลดการเชื่อมต่อ wePAY ไม่ได้ กรุณาเปิดหน้านี้ใหม่
        </p>
    );
}
