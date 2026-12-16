import { ArrowLeft, BookOpen, Clock } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import type { Guide } from "@/content/guides";

import GuideBlocks from "./guide-blocks";

/**
 * หน้าอ่านบทความคู่มือ 1 เรื่อง (แอดมิน /admin/help/<slug> · ลูกค้า /help/<slug>)
 * ซ้าย = เนื้อหา · ขวา (จอใหญ่) = เรื่องอื่นในหัวข้อเดียวกัน
 */
export default function GuideArticle({
    guide,
    topicLabel,
    related,
    basePath,
}: {
    guide: Guide;
    topicLabel: string;
    related: Guide[];
    basePath: string;
}) {
    const steps = guide.blocks.filter((b) => b.type === "step").length;
    const page = guide.pages?.[0];

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
            <article className="min-w-0">
                <Link
                    href={basePath}
                    className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" /> คู่มือทั้งหมด
                </Link>
                <p className="text-sm font-medium text-primary">{topicLabel}</p>
                <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{guide.title}</h1>
                {guide.summary && <p className="mt-1 text-muted-foreground">{guide.summary}</p>}
                <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {steps > 0 && (
                        <span className="inline-flex items-center gap-1">
                            <Clock className="size-3.5" aria-hidden="true" /> {steps} ขั้นตอน
                        </span>
                    )}
                    {guide.source === "store" && <span>เขียนโดยร้าน</span>}
                </p>

                {guide.soon && (
                    <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm">
                        ระบบนี้กำลังจะมาเร็ว ๆ นี้ ตอนนี้ยังไม่เปิดให้ใช้ในเว็บ
                    </p>
                )}

                <div className="mt-5 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
                    <GuideBlocks title={guide.title} blocks={guide.blocks} />
                </div>

                {page && !guide.soon && (
                    <Link href={page} className={buttonVariants({ variant: "outline", className: "mt-4" })}>
                        เปิดหน้านี้
                    </Link>
                )}
            </article>

            {related.length > 0 && (
                <aside className="lg:pt-16">
                    <h2 className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                        <BookOpen className="size-4 text-primary" aria-hidden="true" /> เรื่องอื่นใน{topicLabel}
                    </h2>
                    <ul className="flex flex-col gap-1">
                        {related.map((g) => (
                            <li key={g.slug}>
                                <Link
                                    href={`${basePath}/${g.slug}`}
                                    className="block rounded-lg px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                    {g.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </aside>
            )}
        </div>
    );
}
