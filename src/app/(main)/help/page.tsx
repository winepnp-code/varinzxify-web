import type { Metadata } from "next";
import { Headset } from "lucide-react";
import Link from "next/link";

import HelpCenter from "@/components/features/help/help-center";
import { PageTitle } from "@/components/ui/states";
import { TOPICS } from "@/content/guides/topics";
import { getSettings } from "@/lib/data";
import { helpLink } from "@/lib/features";
import { loadGuides, toCards } from "@/lib/help";

export const metadata: Metadata = { title: "คู่มือการใช้งาน", alternates: { canonical: "/help" } };

/**
 * คู่มือการใช้งานสำหรับลูกค้า (/help)
 * เนื้อหา = src/content/guides/customer + บทความลูกค้าที่ร้านเขียนเอง (/admin/help/articles) ← lib/help.ts
 * ยังไม่เจอคำตอบ → ลิงก์ไปหน้าช่วยเหลือ/แจ้งเคลม (helpLink ใน lib/features.ts)
 */
export default async function HelpPage() {
    const [guides, settings] = await Promise.all([loadGuides("customer"), getSettings()]);
    const help = helpLink(settings.features);
    return (
        <div className="container-page max-w-5xl pb-12">
            <PageTitle title="คู่มือการใช้งาน" subtitle="อ่านวิธีทำทีละขั้น หรือกด «พาไปดู» ให้ระบบชี้ปุ่มบนหน้าจริง" />
            <HelpCenter
                cards={toCards(guides)}
                topics={TOPICS.customer}
                basePath="/help"
                placeholder="อยากทำอะไร เช่น เติมเงิน เคลม ลืมรหัสผ่าน"
            />
            {help && (
                <Link
                    href={help.href}
                    className="mt-8 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary/60"
                >
                    <Headset className="size-6 text-primary" aria-hidden="true" />
                    <span>
                        <span className="block font-medium">ยังไม่เจอคำตอบ?</span>
                        <span className="text-sm text-muted-foreground">{help.label}</span>
                    </span>
                </Link>
            )}
        </div>
    );
}
