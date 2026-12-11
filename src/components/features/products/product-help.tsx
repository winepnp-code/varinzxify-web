import { MessageCircleQuestion, Star } from "lucide-react";
import Link from "next/link";

import { PinnedBadge, ReviewReply } from "@/components/features/reviews/review-extras";
import { getContent, getProductReviews, getSettings } from "@/lib/data";
import { isOn, routeOff } from "@/lib/features";
import { cn } from "@/lib/utils";

/**
 * รีวิว + คำถามที่พบบ่อย วางใต้ปุ่มซื้อในหน้าสินค้า ← app/(main)/products/[slug]/page.tsx
 * ให้ลูกค้าตัดสินใจได้โดยไม่ต้องออกจากหน้า (ROADMAP ระยะกลาง ข้อ 5)
 *   รีวิว: API GET /reviews?product_id= (เฉพาะที่แอดมินเผยแพร่) · ปิดได้ที่ระบบหน้าเว็บ "reviews"
 *   คำถาม: FAQ ของร้าน (หลังบ้าน → เนื้อหา → FAQ) 3 ข้อแรก · ปิดได้ที่ระบบหน้าเว็บ "faq"
 */

type Review = {
    id: string;
    rating: number;
    body: string | null;
    reply?: string | null;
    pinned?: boolean;
    created_at: string;
};

/** ดาว 5 ดวง (ระบายตามคะแนน) */
function Stars({ rating, className }: { rating: number; className?: string }) {
    return (
        <span className={cn("flex text-warning", className)} aria-label={`${rating} จาก 5 ดาว`}>
            {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className={cn("size-4", i < Math.round(rating) && "fill-current")} aria-hidden="true" />
            ))}
        </span>
    );
}

export async function ProductReviews({
    productId,
    slug,
    ratingAvg,
    ratingCount,
}: {
    productId: string;
    slug: string;
    ratingAvg: number;
    ratingCount: number;
}) {
    const settings = await getSettings();
    if (!isOn(settings.features, "reviews")) return null;
    const reviews = (await getProductReviews(productId, slug).catch(() => [])) as Review[];

    return (
        <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24 flex flex-col gap-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 id="reviews-title" className="text-lg">
                    รีวิวจากผู้ซื้อ
                </h2>
                {ratingCount > 0 && (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Stars rating={ratingAvg} />
                        <span>
                            <b className="text-foreground">{ratingAvg.toFixed(1)}</b> จาก {ratingCount} รีวิว
                        </span>
                    </p>
                )}
            </div>
            {reviews.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                    ยังไม่มีรีวิวสินค้านี้ · ซื้อแล้วรีวิวได้จากหน้าคำสั่งซื้อ รับดาวสะสมเพิ่ม
                </p>
            ) : (
                <ul className="flex flex-col gap-2">
                    {reviews.map((r) => (
                        <li key={r.id} className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-4">
                            <div className="flex items-center justify-between gap-2">
                                <Stars rating={r.rating} />
                                <time dateTime={r.created_at} className="text-xs text-muted-foreground">
                                    {new Date(r.created_at).toLocaleDateString("th-TH", { dateStyle: "medium" })}
                                </time>
                            </div>
                            <PinnedBadge pinned={r.pinned} />
                            {r.body && <p className="text-[15px]">{r.body}</p>}
                            <ReviewReply reply={r.reply} storeName={settings.store.name} />
                        </li>
                    ))}
                </ul>
            )}
            <Link
                href="/reviews"
                className="self-start text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
                ดูรีวิวทั้งร้าน
            </Link>
        </section>
    );
}

export async function ProductFaq({ limit = 3 }: { limit?: number }) {
    const [{ faqs }, settings] = await Promise.all([getContent(), getSettings()]);
    const faqOn = isOn(settings.features, "faq");
    const contactOn = !routeOff(settings.features, "/contact");
    if ((!faqOn || faqs.length === 0) && !contactOn) return null;

    return (
        <section aria-labelledby="ask-title" className="flex flex-col gap-3">
            <h2 id="ask-title" className="text-lg">
                ถามก่อนซื้อ
            </h2>
            {faqOn && faqs.length > 0 && (
                <div className="flex flex-col gap-2">
                    {faqs.slice(0, limit).map((f) => (
                        <details
                            key={f.id}
                            className="group rounded-xl border border-border bg-card px-4 py-3 open:bg-muted/40"
                        >
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                                {f.question}
                                <span
                                    aria-hidden="true"
                                    className="text-muted-foreground transition-transform group-open:rotate-45"
                                >
                                    +
                                </span>
                            </summary>
                            <p className="pt-2 text-sm text-muted-foreground">{f.answer}</p>
                        </details>
                    ))}
                </div>
            )}
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <MessageCircleQuestion className="size-4 text-primary" aria-hidden="true" />
                ยังมีคำถาม?
                {faqOn && faqs.length > limit && (
                    <Link href="/faq" className="font-medium text-primary underline-offset-4 hover:underline">
                        ดูคำถามทั้งหมด
                    </Link>
                )}
                {contactOn && (
                    <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
                        ทักถามร้าน
                    </Link>
                )}
            </p>
        </section>
    );
}
