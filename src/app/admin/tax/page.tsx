import Link from "next/link";

import SettingForm from "@/components/features/admin/setting-form";
import { SETTING_META } from "@/components/features/admin/settings-meta";
import TaxInvoicesPanel from "@/components/features/admin/tax-invoices-panel";
import TaxRequestsPanel from "@/components/features/admin/tax-requests-panel";
import TaxSummary from "@/components/features/admin/tax-summary";
import { AdminHeader, flat, type SP } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { settingPermission } from "@/lib/validators/access";

export const metadata = { title: "ภาษี" };

/**
 * หน้าภาษีหน้าเดียว: ยอดสรุปรายเดือน + แท็บ คำขอ · ใบที่ออกแล้ว · ตั้งค่า (?tab=requests|invoices|settings)
 *   ยอดสรุป/คำขอ/ใบ ใช้สิทธิ์ payments.manage · ตั้งค่าใช้ settings.manage · เห็นเฉพาะแท็บที่มีสิทธิ์
 *   ลิงก์เดิม /admin/tax-requests, /admin/tax-invoices, /admin/settings/tax พามาที่นี่ (อีเมลเก่าใช้ลิงก์เดิม)
 */
export default async function AdminTax({ searchParams }: { searchParams: SP }) {
    const settingsPerm = settingPermission("tax");
    const actor = await requireStaff(["payments.manage", settingsPerm]);
    const sp = flat(await searchParams);
    const canTax = actor.permissions.has("payments.manage");
    const tabs = [
        ...(canTax
            ? [
                  { key: "requests", label: "คำขอใบกำกับ" },
                  { key: "invoices", label: "ใบที่ออกแล้ว" },
              ]
            : []),
        ...(actor.permissions.has(settingsPerm) ? [{ key: "settings", label: "ตั้งค่าภาษี" }] : []),
    ];
    const tab = (tabs.find((t) => t.key === sp.tab) ?? tabs[0]!).key;
    const month = sp.month ? `&month=${encodeURIComponent(sp.month)}` : "";
    return (
        <>
            <AdminHeader title="ภาษี" subtitle="ยอดสรุป คำขอ ใบกำกับที่ออก และตั้งค่าใบกำกับภาษี รวมไว้หน้าเดียว" />
            {canTax && tab !== "settings" && <TaxSummary month={sp.month} tab={tab} />}
            <nav aria-label="หัวข้อภาษี" className="mb-4 flex gap-2 overflow-x-auto pb-1">
                {tabs.map((t) => (
                    <Link
                        key={t.key}
                        href={`?tab=${t.key}${month}`}
                        aria-current={t.key === tab ? "page" : undefined}
                        className="shrink-0 rounded-full bg-muted px-4 py-2 text-sm text-muted-foreground hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:font-medium aria-[current=page]:text-primary-foreground"
                    >
                        {t.label}
                    </Link>
                ))}
            </nav>
            {tab === "requests" ? (
                <TaxRequestsPanel sp={sp} />
            ) : tab === "invoices" ? (
                <TaxInvoicesPanel sp={sp} />
            ) : (
                <div className="max-w-6xl">
                    <p className="mb-3 text-sm text-muted-foreground">{SETTING_META.tax!.hint}</p>
                    <SettingForm
                        settingKey="tax"
                        value={(await adminApi.setting("tax")) as Record<string, unknown>}
                        meta={SETTING_META.tax!}
                    />
                </div>
            )}
        </>
    );
}
