"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

import { runRetentionNow } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirm, toast } from "@/components/ui/overlay";

type Counts = {
    slips: number;
    audit_logs: number;
    outbox: number;
    notifications: number;
    mail_code_lookups: number;
    price_sync_log: number;
    provider_callbacks: number;
    unlinked_files: number;
    receipt_pdfs: number;
};

/** ชื่อรายการที่ลบ (ตรงกับ retention_logs() ← varinzxify-api/supabase/migrations/20270131000000_storage_saving.sql) · days เป็นตัวเลข = ระบบกำหนดตายตัว */
const ROWS: { key: keyof Counts; label: string; days: "slip_days" | "audit_days" | "log_days" | number }[] = [
    { key: "slips", label: "รูปสลิปที่ตรวจแล้ว (ข้อมูลการชำระเงินยังอยู่)", days: "slip_days" },
    { key: "audit_logs", label: "ประวัติการดำเนินการของทีมงาน", days: "audit_days" },
    { key: "outbox", label: "คิวงานที่ทำเสร็จแล้ว", days: "log_days" },
    { key: "notifications", label: "แจ้งเตือนที่ลูกค้าอ่านแล้ว", days: "log_days" },
    { key: "mail_code_lookups", label: "ประวัติค้นรหัสยืนยันจากอีเมล", days: "log_days" },
    { key: "price_sync_log", label: "ประวัติดึงราคา wePAY", days: "log_days" },
    { key: "provider_callbacks", label: "บันทึกที่ wePAY แจ้งผลกลับมา", days: "log_days" },
    { key: "unlinked_files", label: "รูปที่อัปโหลดแล้วไม่ได้ใช้", days: 30 },
    { key: "receipt_pdfs", label: "สำเนาใบเสร็จ PDF (กดโหลดใหม่ได้เสมอ)", days: 1 },
];

const total = (c: Counts) => ROWS.reduce((n, r) => n + c[r.key], 0);
const when = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });

/**
 * การ์ด "ลบสลิปและประวัติเก่าอัตโนมัติ" ในหน้า /admin/storage
 *   ข้อมูล: API GET /admin/retention · ปุ่มลบตอนนี้ → runRetentionNow (app/actions/admin.ts) → POST /admin/retention/run
 *   ตั้งจำนวนวัน/เปิดปิด: /admin/settings/retention (ฟอร์มค่าตั้งทั่วไป)
 */
export default function RetentionPanel({
    settings,
    pending: due,
    last,
}: {
    settings: { enabled: boolean; slip_days: number; audit_days: number; log_days: number };
    pending: Counts;
    last: { at: string; counts: Counts } | null;
}) {
    const [busy, start] = useTransition();
    const count = total(due);
    // retention_slips() และ storage_junk() นับได้สูงสุด 1000 ต่อครั้ง
    const fmt = (k: keyof Counts, n: number) => (["slips", "unlinked_files", "receipt_pdfs"].includes(k) && n >= 1000 ? "1,000+" : n.toLocaleString("th-TH"));

    async function runNow() {
        if (
            !(await confirm({
                title: `ลบข้อมูลเก่า ${count.toLocaleString("th-TH")} รายการตอนนี้?`,
                description: "ลบแล้วกู้คืนไม่ได้ · ไม่ลบคำสั่งซื้อ การเงิน หรือใบกำกับภาษี",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await runRetentionNow();
            if (res.ok) {
                const n = total(res.data);
                toast.success(n ? `ลบข้อมูลเก่าแล้ว ${n.toLocaleString("th-TH")} รายการ` : "ไม่มีข้อมูลเก่าให้ลบ");
            } else toast.result(res, "");
        });
    }

    return (
        <section className="mt-6 rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-medium">
                    <Trash2 className="size-5 text-primary" aria-hidden="true" /> ลบสลิปและประวัติเก่าอัตโนมัติ
                </h2>
                <Badge tone={settings.enabled ? "mint" : "neutral"}>
                    {settings.enabled ? "เปิดอยู่ · ทุกวันตี 3" : "ปิดอยู่"}
                </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
                {last
                    ? `ลบล่าสุด ${when(last.at)} · ${total(last.counts).toLocaleString("th-TH")} รายการ`
                    : "ยังไม่เคยลบ"}
                {" · "}
                <Link href="/admin/settings/retention" className="text-primary hover:underline">
                    ตั้งจำนวนวันที่เก็บ
                </Link>
            </p>

            <table className="mt-4 w-full text-sm">
                <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                        <th className="pb-2 font-normal">รายการ</th>
                        <th className="pb-2 font-normal">เก็บไว้</th>
                        <th className="pb-2 text-right font-normal">ถึงเวลาลบ</th>
                    </tr>
                </thead>
                <tbody>
                    {ROWS.map((r) => (
                        <tr key={r.key} className="border-t border-border">
                            <td className="py-1.5">{r.label}</td>
                            <td className="py-1.5 text-muted-foreground">{typeof r.days === "number" ? r.days : settings[r.days]} วัน</td>
                            <td className="py-1.5 text-right tabular-nums">{fmt(r.key, due[r.key])}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                    ไม่ลบเด็ดขาด: คำสั่งซื้อ การชำระเงิน กระเป๋าเงิน ใบกำกับภาษี · สลิปเติมเงินที่ขอใบกำกับภาษีเก็บไว้เสมอ ·
                    สลิปที่ยังรอตรวจไม่ลบ
                </p>
                <Button variant="outline" loading={busy} disabled={count === 0} onClick={runNow}>
                    {busy ? null : <Trash2 aria-hidden="true" />} ลบตอนนี้
                </Button>
            </div>
        </section>
    );
}
