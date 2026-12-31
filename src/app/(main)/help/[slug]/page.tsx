import type { Metadata } from "next";
import { notFound } from "next/navigation";

import GuideArticle from "@/components/features/help/guide-article";
import { fileGuide } from "@/content/guides";
import { topicLabel } from "@/content/guides/topics";
import { loadGuides } from "@/lib/help";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const guide = fileGuide("customer", slug);
    return {
        title: guide?.title ?? "คู่มือการใช้งาน",
        description: guide?.summary,
        alternates: { canonical: `/help/${slug}` },
    };
}

/** บทความช่วยเหลือลูกค้า 1 เรื่อง (/help/<slug>) ← lib/help.ts · ระบบที่ร้านปิด = 404 */
export default async function HelpArticlePage({ params }: Props) {
    const { slug } = await params;
    const guides = await loadGuides("customer");
    const guide = guides.find((g) => g.slug === slug);
    if (!guide) notFound();
    return (
        <div className="container-page max-w-5xl pb-12 pt-8 sm:pt-12">
            <GuideArticle
                guide={guide}
                topicLabel={topicLabel("customer", guide.topic)}
                related={guides.filter((g) => g.slug !== slug).slice(0, 6)}
                basePath="/help"
            />
        </div>
    );
}
