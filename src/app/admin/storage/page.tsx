import { Cloud, Database, Image as ImageIcon, Palette, Receipt, TriangleAlert } from "lucide-react";
import type { ComponentType } from "react";

import RetentionPanel from "@/components/features/admin/retention-panel";
import { AdminHeader } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const metadata = { title: "พื้นที่เก็บข้อมูล" };

/** ชื่อส่วนของไฟล์ (part จาก DB storage_usage() ← varinzxify-api/supabase/migrations/20261225000100_storage_usage.sql) */
const PARTS: Record<string, { label: string; icon: ComponentType<{ className?: string }> }> = {
    products: { label: "รูปสินค้า", icon: ImageIcon },
    branding: { label: "โลโก้ · แบนเนอร์", icon: Palette },
    slips: { label: "สลิปลูกค้า", icon: Receipt },
    receipts: { label: "ใบเสร็จ PDF", icon: Receipt },
    "tax-invoices": { label: "ใบกำกับภาษี PDF", icon: Receipt },
    avatars: { label: "รูปโปรไฟล์ลูกค้า", icon: ImageIcon },
    "review-images": { label: "รูปรีวิว", icon: ImageIcon },
    "support-attachments": { label: "ไฟล์แนบแจ้งปัญหา", icon: Cloud },
    "font-files": { label: "ไฟล์ฟอนต์", icon: Cloud },
    "font-previews": { label: "ฟอนต์ตัวอย่าง", icon: Cloud },
    "font-licenses": { label: "ใบอนุญาตฟอนต์ PDF", icon: Receipt },
};

/** ไบต์ → ข้อความอ่านง่าย */
function size(b: number) {
    if (b < 1024) return `${b} B`;
    const units = ["KB", "MB", "GB", "TB"];
    let v = b / 1024;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) {
        v /= 1024;
        i++;
    }
    return `${v.toLocaleString("th-TH", { maximumFractionDigits: v < 10 ? 2 : 1 })} ${units[i]}`;
}

/**
 * พื้นที่เก็บข้อมูลของเว็บ (สิทธิ์ settings.manage) → API GET /admin/storage (varinzxify-api/src/modules/admin/storage.service.ts)
 *   เพดานตั้งที่ env SITE_STORAGE_LIMIT_MB ฝั่งเซิร์ฟเวอร์เท่านั้น (เว็บเช่า: ผู้เช่าแก้เองไม่ได้)
 *   เต็มแล้ว: อัปโหลดรูปสินค้า/โลโก้/แบนเนอร์ไม่ได้ แต่ลูกค้ายังซื้อและส่งสลิปได้
 */
export default async function AdminStorage() {
    await requireStaff("settings.manage");
    const [u, retention] = await Promise.all([adminApi.storage(), adminApi.retention()]);
    const pct = u.percent;
    const tone = pct === null ? "bg-primary" : pct >= 100 ? "bg-destructive" : pct >= 80 ? "bg-warning" : "bg-primary";
    // แถบย่อยแต่ละส่วน (สัดส่วนเทียบกับเพดาน หรือยอดรวมถ้าไม่จำกัด)
    const base = u.limit_bytes ?? Math.max(u.total_bytes, 1);
    const rows = [
        ...u.files.map((f) => ({
            key: f.part,
            label: PARTS[f.part]?.label ?? f.part,
            icon: PARTS[f.part]?.icon ?? Cloud,
            bytes: f.bytes,
            note: `${f.count.toLocaleString("th-TH")} ไฟล์`,
        })),
        { key: "database", label: "ฐานข้อมูล", icon: Database, bytes: u.database.bytes, note: "ออเดอร์ สมาชิก ประวัติ ฯลฯ" },
    ].sort((a, b) => b.bytes - a.bytes);

    return (
        <>
            <AdminHeader
                title="พื้นที่เก็บข้อมูล"
                subtitle="ดูว่าเว็บใช้พื้นที่ไปเท่าไร เหลือเท่าไร และอะไรใช้พื้นที่มากที่สุด"
            />

            <section className="mb-6 rounded-2xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-end justify-between gap-2">
                    <p className="text-2xl font-semibold">
                        ใช้ไป {size(u.total_bytes)}
                        {u.limit_bytes !== null && (
                            <span className="text-base font-normal text-muted-foreground"> จาก {size(u.limit_bytes)}</span>
                        )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                        {u.remaining_bytes === null ? "ไม่จำกัดพื้นที่" : `เหลือ ${size(u.remaining_bytes)} · ${pct}%`}
                    </p>
                </div>
                <div
                    className="mt-3 h-3 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label="พื้นที่ที่ใช้ไป"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct ?? undefined}
                >
                    <div
                        className={cn("h-full rounded-full", tone)}
                        style={{ width: `${pct ?? Math.min(100, (u.total_bytes / base) * 100)}%` }}
                    />
                </div>
                {u.limit_bytes === null ? (
                    <p className="mt-3 text-xs text-muted-foreground">
                        ยังไม่ได้ตั้งเพดาน · ผู้ดูแลเว็บตั้งได้ที่เซิร์ฟเวอร์ด้วยค่า SITE_STORAGE_LIMIT_MB
                    </p>
                ) : pct !== null && pct >= 80 ? (
                    <p
                        className={cn(
                            "mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-sm",
                            pct >= 100 ? "bg-destructive/10 text-destructive" : "bg-warning/15 text-warning",
                        )}
                    >
                        <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                        {pct >= 100
                            ? "พื้นที่เต็มแล้ว อัปโหลดรูปใหม่ไม่ได้ (ลูกค้ายังซื้อและส่งสลิปได้) · ลบรูปที่ไม่ใช้ หรือติดต่อผู้ดูแลเว็บ"
                            : "พื้นที่ใกล้เต็ม · ลบรูปที่ไม่ใช้ หรือติดต่อผู้ดูแลเว็บเพื่อเพิ่มพื้นที่"}
                    </p>
                ) : null}
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-border bg-card p-5">
                    <h2 className="mb-4 font-medium">แยกตามประเภท</h2>
                    <ul className="flex flex-col gap-4">
                        {rows.map((r) => (
                            <li key={r.key}>
                                <div className="mb-1 flex items-center gap-2 text-sm">
                                    <r.icon className="size-4 text-muted-foreground" />
                                    <span className="flex-1">{r.label}</span>
                                    <span className="text-muted-foreground">{r.note}</span>
                                    <b className="w-20 text-right font-medium">{size(r.bytes)}</b>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary/70"
                                        style={{ width: `${Math.min(100, (r.bytes / base) * 100)}%` }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="rounded-2xl border border-border bg-card p-5">
                    <h2 className="mb-1 font-medium">ตารางที่ใหญ่ที่สุดในฐานข้อมูล</h2>
                    <p className="mb-3 text-xs text-muted-foreground">รวมดัชนีค้นหาแล้ว · ตารางประวัติ/บันทึกมักโตเร็วที่สุด</p>
                    <table className="w-full text-sm">
                        <tbody>
                            {u.database.tables.map((t) => (
                                <tr key={t.name} className="border-t border-border first:border-0">
                                    <td className="py-1.5 font-mono text-xs">{t.name}</td>
                                    <td className="py-1.5 text-right">{size(t.bytes)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            </div>

            {/* ลบสลิป/ประวัติเก่าอัตโนมัติ (API /admin/retention ← retention.service.ts) */}
            <RetentionPanel {...retention} />

            <section className="mt-6 rounded-2xl bg-muted p-5 text-sm text-muted-foreground">
                <h2 className="mb-2 font-medium text-foreground">วิธีลดพื้นที่เพิ่ม</h2>
                <ul className="list-disc space-y-1 ps-5">
                    <li>ลบรูปสินค้าที่ไม่ใช้แล้วในหน้าแก้สินค้า (รูปถูกย่อเป็น WebP ตอนอัปโหลดอยู่แล้ว)</li>
                    <li>เปลี่ยนแบนเนอร์/โลโก้ ระบบลบไฟล์เก่าให้เอง</li>
                    <li>ลดจำนวนวันที่เก็บสลิปและประวัติได้ที่ "ตั้งจำนวนวันที่เก็บ" ด้านบน</li>
                </ul>
            </section>
        </>
    );
}
