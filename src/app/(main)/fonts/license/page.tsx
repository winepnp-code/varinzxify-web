import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { fontApi } from "@/lib/api/endpoints";
import { demoMode } from "@/lib/data";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "ประเภทใบอนุญาตฟอนต์", alternates: { canonical: "/fonts/license" } };

/**
 * อธิบายประเภทใบอนุญาตทั้งหมด (แอดมินตั้งที่ /admin/r/font_license_tiers) + ข้อห้ามรวม
 * ข้อมูล: API GET /fonts/home → tiers (varinzxify-api/src/modules/fonts)
 */
export default async function FontLicensePage() {
    await requireChannel("fonts");
    const tiers = demoMode ? [] : (await fontApi.home()).tiers;
    return (
        <div className="container-page flex max-w-4xl flex-col gap-8 pb-14 pt-10">
            <header className="space-y-2">
                <p className="text-sm font-medium text-primary">Font License</p>
                <h1 className="text-3xl">ประเภทใบอนุญาตฟอนต์</h1>
                <p className="text-muted-foreground">
                    ทุกการซื้อได้ใบรับรองสิทธิ์ (PDF) พร้อมเลขที่และ QR ให้ผู้ว่าจ้างหรือลูกค้าของคุณ{" "}
                    <Link href="/fonts/verify" className="text-primary hover:underline">
                        ตรวจสอบได้
                    </Link>{" "}
                    เลือกประเภทให้ตรงกับการใช้งานจริง
                </p>
            </header>
            <ol className="grid gap-3 md:grid-cols-2">
                {tiers.map((t) => (
                    <li
                        key={t.code}
                        className="space-y-1.5 rounded-2xl border border-border bg-card p-5"
                    >
                        <p className="flex flex-wrap items-center gap-2 font-sans text-base font-bold sm:text-lg">
                            <span>
                                {t.name} {t.emoji}
                            </span>
                            {t.recommended && <Badge tone="peach">แนะนำ</Badge>}
                        </p>
                        {t.audience && <p className="text-sm text-muted-foreground">{t.audience}</p>}
                        {t.usage && (
                            <p className="text-sm">
                                <span className="font-medium">การใช้งาน:</span> {t.usage}
                            </p>
                        )}
                        {t.conditions && (
                            <p className="text-sm">
                                <span className="font-medium">เงื่อนไข:</span> {t.conditions}
                            </p>
                        )}
                        {t.devices && <p className="text-sm text-muted-foreground">ติดตั้งได้ไม่เกิน {t.devices} เครื่อง</p>}
                    </li>
                ))}
            </ol>
            <section className="space-y-2 rounded-2xl bg-muted/60 p-5 text-sm">
                <h2 className="text-lg">ข้อห้ามทุกประเภทสิทธิ์</h2>
                <ul className="list-disc space-y-1 ps-5">
                    <li>ห้ามแจกจ่าย ขายต่อ หรือส่งต่อไฟล์ฟอนต์ (.ttf / .otf / .woff) ให้ผู้อื่น ทุกกรณี</li>
                    <li>ห้ามดัดแปลงหรือคัดลอกรูปตัวอักษรไปทำเป็นฟอนต์ใหม่</li>
                    <li>ส่งงานให้ลูกค้าเป็นไฟล์ภาพ PDF หรือแปลงเป็นเส้น (outline) ได้ตามประเภทสิทธิ์</li>
                    <li>ใบอนุญาตผูกกับผู้ถือสิทธิ์ตามชื่อบนใบรับรอง โอนให้ผู้อื่นไม่ได้</li>
                </ul>
            </section>
        </div>
    );
}
