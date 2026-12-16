import type { Metadata } from "next";
import { Headset, MessageCircleQuestion } from "lucide-react";
import Link from "next/link";

import HelpCenter from "@/components/features/help/help-center";
import { PageTitle } from "@/components/ui/states";
import { TOPICS } from "@/content/guides/topics";
import { loadGuides, toCards } from "@/lib/help";

export const metadata: Metadata = { title: "ศูนย์ช่วยเหลือ", alternates: { canonical: "/help" } };

/**
 * ศูนย์ช่วยเหลือลูกค้า (/help)
 * เนื้อหา = src/content/guides/customer + บทความลูกค้าที่ร้านเขียนเอง (/admin/help/articles) ← lib/help.ts
 * ยังไม่เจอคำตอบ → ลิงก์ไป /faq และ /support
 */
export default async function HelpPage() {
    const guides = await loadGuides("customer");
    return (
        <div className="container-page max-w-5xl pb-12">
            <PageTitle title="ศูนย์ช่วยเหลือ" subtitle="อ่านวิธีทำทีละขั้น หรือกด «พาไปดู» ให้ระบบชี้ปุ่มบนหน้าจริง" />
            <HelpCenter
                cards={toCards(guides)}
                topics={TOPICS.customer}
                basePath="/help"
                placeholder="อยากทำอะไร เช่น เติมเงิน เคลม ลืมรหัสผ่าน"
            />
            <section className="mt-8 grid gap-3 sm:grid-cols-2">
                <Link
                    href="/faq"
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary/60"
                >
                    <MessageCircleQuestion className="size-6 text-primary" aria-hidden="true" />
                    <span>
                        <span className="block font-medium">คำถามที่พบบ่อย</span>
                        <span className="text-sm text-muted-foreground">คำตอบสั้น ๆ จากร้าน</span>
                    </span>
                </Link>
                <Link
                    href="/support"
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary/60"
                >
                    <Headset className="size-6 text-primary" aria-hidden="true" />
                    <span>
                        <span className="block font-medium">ยังไม่เจอคำตอบ?</span>
                        <span className="text-sm text-muted-foreground">แจ้งปัญหาให้ทีมงานช่วย</span>
                    </span>
                </Link>
            </section>
        </div>
    );
}
