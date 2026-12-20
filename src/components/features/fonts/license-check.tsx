import { BadgeCheck, CircleAlert, CircleX } from "lucide-react";

import { cn } from "@/lib/utils";
import type { FontLicenseCheck } from "@api/modules/fonts";

/**
 * ผลตรวจใบอนุญาต (หน้า /fonts/verify และ /fonts/verify/[token] ที่ QR ในใบรับรองพามา)
 * ข้อมูล API GET /fonts/verify (varinzxify-api/src/modules/fonts/font.service.ts verify) ไม่มีอีเมล/เลขออเดอร์
 */
const thaiDate = (iso: string) =>
    new Date(iso).toLocaleDateString("th-TH", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Bangkok",
    });

export function LicenseCheck({ result }: { result: FontLicenseCheck | null }) {
    if (!result)
        return (
            <div className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-card p-5 sm:p-6">
                <CircleX className="size-7 shrink-0 text-destructive" aria-hidden="true" />
                <div>
                    <p className="text-lg font-bold">ไม่พบใบอนุญาตนี้</p>
                    <p className="text-sm text-muted-foreground">ตรวจเลขที่ใบอนุญาตอีกครั้ง หรือสแกน QR บนใบรับรองโดยตรง</p>
                </div>
            </div>
        );
    const view = {
        active: { icon: BadgeCheck, tone: "border-success/40", color: "text-success", title: "ใบอนุญาตถูกต้อง ใช้งานได้" },
        upgraded: {
            icon: CircleAlert,
            tone: "border-warning/40",
            color: "text-warning",
            title: `อัปเกรดสิทธิ์แล้ว${result.upgraded_to ? ` → ใบใหม่ ${result.upgraded_to}` : ""}`,
        },
        revoked: { icon: CircleX, tone: "border-destructive/40", color: "text-destructive", title: "ใบอนุญาตนี้ถูกเพิกถอนแล้ว" },
    }[result.status];
    const Icon = view.icon;
    const rows: [string, string][] = [
        ["เลขที่ใบอนุญาต", result.license_no],
        ["ฟอนต์", result.font_name],
        ["ประเภทสิทธิ์", result.tier_name],
        ["ผู้ถือสิทธิ์", result.holder_name],
        ["ออกให้เมื่อ", thaiDate(result.issued_at)],
        ...(result.revoked_at ? ([["เพิกถอนเมื่อ", thaiDate(result.revoked_at)]] as [string, string][]) : []),
    ];
    return (
        <div className={cn("space-y-4 rounded-2xl border bg-card p-5 sm:p-6", view.tone)}>
            <p className={cn("flex items-center gap-2 text-xl font-bold", view.color)}>
                <Icon className="size-7" aria-hidden="true" />
                {view.title}
            </p>
            <dl className="divide-y divide-border">
                {rows.map(([k, v]) => (
                    <div key={k} className="flex flex-wrap justify-between gap-2 py-3">
                        <dt className="text-sm text-muted-foreground">{k}</dt>
                        <dd className="font-semibold">{v}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}
