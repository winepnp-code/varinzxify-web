"use client";

import { Plus, Search } from "lucide-react";
import { useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

type Faq = { id: string; question: string; answer: string };

/**
 * คำถามที่พบบ่อย: ช่องค้นหา + รายการกดเปิดคำตอบ ← ข้อมูลจากหลังบ้าน เนื้อหา → FAQ
 * ใช้ที่: app/(main)/support/page.tsx (คู่กับฟอร์มแจ้งปัญหา) และ app/(main)/faq/page.tsx (เมื่อร้านปิดระบบแจ้งปัญหา)
 */
export default function FaqList({
    faqs,
    formHref,
    limit = 6,
}: {
    faqs: Faq[];
    /** ลิงก์ไปฟอร์มแจ้งปัญหา แสดงเมื่อค้นไม่เจอ */
    formHref?: string;
    /** จำนวนที่แสดงก่อนกด "ดูทั้งหมด" */
    limit?: number;
}) {
    const [query, setQuery] = useState("");
    const [all, setAll] = useState(false);

    // ต้องเจอครบทุกคำที่พิมพ์ (คั่นด้วยเว้นวรรค) ทั้งในคำถามและคำตอบ
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matched = faqs.filter((f) => {
        const text = `${f.question} ${f.answer}`.toLowerCase();
        return words.every((w) => text.includes(w));
    });
    const shown = all || words.length ? matched : matched.slice(0, limit);

    if (!faqs.length) return <p className="text-sm text-muted-foreground">ร้านยังไม่ได้ใส่คำถามที่พบบ่อย</p>;

    return (
        <div className="flex flex-col gap-3">
            <label className="relative block">
                <span className="sr-only">ค้นหาคำถาม</span>
                <Search
                    className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                />
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="พิมพ์สิ่งที่อยากรู้ เช่น สลิป ประกัน"
                    className="h-12 w-full rounded-xl border border-input bg-card ps-12 pe-4 text-base focus-visible:outline-2 focus-visible:outline-ring"
                />
            </label>

            {shown.length > 0 ? (
                <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                    {shown.map((f) => (
                        <details key={f.id} className="group open:bg-muted/40">
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium hover:bg-muted/40 [&::-webkit-details-marker]:hidden">
                                {f.question}
                                <Plus
                                    className="size-4 shrink-0 text-primary transition-transform group-open:rotate-45"
                                    aria-hidden="true"
                                />
                            </summary>
                            <p className="whitespace-pre-line px-5 pb-4 text-[15px] text-muted-foreground">{f.answer}</p>
                        </details>
                    ))}
                </div>
            ) : (
                <div
                    role="status"
                    className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground"
                >
                    <p>ไม่เจอคำตอบเรื่อง «{query.trim()}»</p>
                    {formHref && (
                        <a href={formHref} className={buttonVariants({ variant: "soft", size: "sm" })}>
                            แจ้งทีมงาน
                        </a>
                    )}
                </div>
            )}
            {shown.length < matched.length && (
                <Button type="button" variant="ghost" size="sm" className="self-center" onClick={() => setAll(true)}>
                    ดูทั้งหมด {matched.length} คำถาม
                </Button>
            )}
        </div>
    );
}

/** ข้อมูล FAQ ให้ Google แสดงในผลค้นหา (schema.org) */
export function FaqJsonLd({ faqs }: { faqs: Faq[] }) {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
    };
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
    );
}
