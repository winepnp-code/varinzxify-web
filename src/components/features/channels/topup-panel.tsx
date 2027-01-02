import Link from "next/link";
import { notFound } from "next/navigation";

import CreditTopup from "@/components/features/account/credit-topup";
import WalletOnlineTopup from "@/components/features/account/wallet-online-topup";
import WalletGiftTopup from "@/components/features/account/wallet-gift-topup";
import WalletTopup from "@/components/features/account/wallet-topup";
import { accountApi, taxApi } from "@/lib/api/endpoints";
import { getActor, memberData } from "@/lib/auth";
import { visibleAccounts } from "@/lib/banks";
import { getSettings } from "@/lib/data";
import { formatTHB } from "@/lib/validators/money";

import { availableTopupOptions, topupOptions } from "./topup-methods";

/** แจ้งก่อนจ่าย: เงื่อนไขขอใบกำกับภาษีเต็มรูป (กติกาอยู่ที่ API modules/invoices/tax.service.ts) */
function TaxBeforePay({ sameMonth, days }: { sameMonth: boolean; days: number }) {
    return (
        <p className="rounded-xl bg-pastel-lavender px-4 py-3 text-sm">
            <strong>ต้องการใบกำกับภาษีเต็มรูปในนามบริษัท:</strong> โอนจากบัญชีชื่อบริษัท แล้ว
            {sameMonth ? "ขอภายในเดือนที่จ่าย" : `ขอภายใน ${days} วันหลังจ่าย`} ที่{" "}
            <Link href="/account/tax-invoices" className="text-primary hover:underline">
                หน้าใบกำกับภาษี
            </Link>
        </p>
    );
}

type TopupPath = "/topup" | "/account/wallet/topup";

/**
 * เนื้อหาหน้าเติมเงิน (ใช้ร่วม 2 หน้า):
 *   - /topup                   ช่องทางขาย "เติมเงิน" แยกหน้า (app/(main)/topup/page.tsx)
 *   - /account/wallet/topup    ในหน้าบัญชี + หน้ากลับมาจากผู้ให้บริการชำระเงิน (?charge=)
 * ข้อมูล: ยอดเงิน → API GET /wallet · ช่องทางอัตโนมัติ → GET /wallet/topups/methods (varinzxify-api/src/modules/wallet)
 * บัญชีรับโอน: ค่าตั้ง payment_info (หลังบ้าน → ข้อมูลรับชำระเงิน)
 * เช็คการเข้าระบบในนี้ (memberData) พร้อมกับโหลดข้อมูล · ยังไม่ล็อกอิน → ไปหน้าเข้าสู่ระบบแล้วกลับมาที่ basePath
 */
export async function TopupPanel({
    basePath,
    charge,
    method,
}: {
    basePath: TopupPath;
    charge?: string;
    method?: string;
}) {
    const option = topupOptions.find(({ id }) => id === method);
    if (method !== undefined && !option) notFound();
    const [settings, wallet, methods, actor, tax] = await memberData(basePath, Promise.all([
        getSettings(),
        accountApi.wallet(),
        accountApi.topupMethods(),
        getActor(),
        taxApi.eligible().catch(() => null), // โหลดไม่ได้ = ไม่แสดงหมายเหตุภาษี ไม่ขวางการเติมเงิน
    ]));
    const taxNote = tax?.allowed && tax.enabled && <TaxBeforePay sameMonth={tax.same_month_only} days={tax.request_days} />;
    const pay = settings.payment_info;
    const accounts = methods.bank === true && pay ? visibleAccounts(pay)
        .filter((row) => row.bank !== "promptpay" && row.bank !== "truemoney" && row.account_no.replace(/\D/g, "").length >= 6) : [];
    const activeCharge = typeof charge === "string" && /^[0-9a-f-]{36}$/i.test(charge) ? charge : undefined;
    const available = availableTopupOptions(methods, accounts.length > 0);

    if (option && option.id !== "promptpay") {
        return (
            <div className="space-y-5">
                <header className="space-y-2">
                    <Link href={basePath} className="text-sm text-primary hover:underline">
                        กลับไปเลือกช่องทาง
                    </Link>
                    <h1 className="text-3xl">เติมเงิน · {option.label}</h1>
                    <p className="text-sm text-muted-foreground">
                        ยอดคงเหลือ <strong className="text-foreground">{formatTHB(wallet.balance_satang)}</strong>
                    </p>
                </header>
                {taxNote}
                {available.some(({ id }) => id === option.id) ? (
                    option.id === "bank" ? (
                        <WalletTopup accounts={accounts} slipNote={pay?.slip_note?.trim()} presets={methods.rules.presets.map((n) => n / 100)} minBaht={methods.rules.min_satang / 100} />
                    ) : option.id === "gift" ? (
                        <WalletGiftTopup feeBps={methods.rules.gift_fee_bps} />
                    ) : (
                        <WalletOnlineTopup method={option.id} />
                    )
                ) : (
                    <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                        ช่องทางนี้ปิดใช้งานอยู่ กรุณาเลือกช่องทางอื่น
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-5">
            {option && <Link href={basePath} className="text-sm text-primary hover:underline">กลับไปเลือกช่องทาง</Link>}
            {taxNote}
            <CreditTopup key={activeCharge ?? "new"} enabled={{ bank: !option && accounts.length > 0, promptpay: methods.promptpay, gift: !option && methods.gift }}
                canConfigure={actor?.permissions.has("settings.manage")}
                rules={methods.rules} balance={wallet.balance_satang} accounts={accounts} slipNote={pay?.slip_note?.trim()}
                initialCharge={activeCharge} basePath={basePath} />
            {wallet.gateway_topups.length > 0 && (
                <section className="rounded-2xl border border-border bg-card p-5">
                    <h2 className="mb-3 text-lg">รายการเติมเงินอัตโนมัติล่าสุด</h2>
                    <ul className="divide-y divide-border text-sm">
                        {wallet.gateway_topups.map((item) => (
                            <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2">
                                <span>
                                    {item.method === "promptpay" ? "PromptPay" : "TrueMoney"} ·{" "}
                                    {formatTHB(item.amount_satang)}
                                </span>
                                {item.status === "pending" || item.status === "expired" || item.status === "reconcile" ? (
                                    <Link
                                        className="text-primary hover:underline"
                                        href={`${basePath}?charge=${item.id}`}
                                    >
                                        ตรวจสถานะ
                                    </Link>
                                ) : (
                                    <span>{item.status === "approved" ? "สำเร็จ" : "ไม่สำเร็จ"}</span>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
