import { notFound } from "next/navigation";

import GuideArticle from "@/components/features/help/guide-article";
import { fileGuide } from "@/content/guides";
import { topicLabel } from "@/content/guides/topics";
import { requireStaff } from "@/lib/auth";
import { loadGuides } from "@/lib/help";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
    const { slug } = await params;
    // ชื่อจากคู่มือในโค้ด (บทความของร้านใช้ชื่อทั่วไป เพื่อไม่ต้องเรียก API ซ้ำ)
    return { title: fileGuide("admin", slug)?.title ?? "คู่มือ" };
}

/** บทความคู่มือหลังบ้าน 1 เรื่อง · ไม่มีสิทธิ์ดูเรื่องนี้ = 404 (ไม่บอกว่ามีอยู่) ← lib/help.ts */
export default async function AdminHelpArticle({ params }: Props) {
    const { slug } = await params;
    const actor = await requireStaff();
    const guides = await loadGuides("admin", actor.permissions);
    const guide = guides.find((g) => g.slug === slug);
    if (!guide) notFound();

    return (
        <div className="max-w-5xl">
            <GuideArticle
                guide={guide}
                topicLabel={topicLabel("admin", guide.topic)}
                related={guides.filter((g) => g.topic === guide.topic && g.slug !== slug).slice(0, 8)}
                basePath="/admin/help"
            />
        </div>
    );
}
