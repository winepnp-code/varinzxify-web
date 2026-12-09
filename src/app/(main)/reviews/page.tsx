import { BadgeCheck, Star } from "lucide-react";
import type { Metadata } from "next";

import { PinnedBadge, ReviewReply } from "@/components/features/reviews/review-extras";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { getReviews, getSettings } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "รีวิวร้านค้า", alternates: { canonical: "/reviews" } };

type Review = {
    id: string;
    rating: number;
    body: string | null;
    reply?: string | null;
    pinned?: boolean;
    created_at: string;
    product: { name: string; slug: string } | null;
};

export default async function ReviewsPage() {
    await requireFeature("reviews");
    const [reviews, settings] = await Promise.all([getReviews(50) as Promise<Review[]>, getSettings()]);
    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    return (
        <div className="container-page max-w-3xl pb-10">
            <PageTitle
                title="รีวิวร้านค้า"
                subtitle={reviews.length ? `คะแนนเฉลี่ย ${avg.toFixed(1)} จาก ${reviews.length} รีวิวล่าสุด` : undefined}
            />
            {reviews.length ? (
                <ul className="flex flex-col gap-3">
                    {reviews.map((r) => (
                        <li key={r.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex text-warning" aria-label={`${r.rating} จาก 5 ดาว`}>
                                    {Array.from({ length: 5 }, (_, i) => (
                                        <Star
                                            key={i}
                                            className={cn("size-4", i < r.rating && "fill-current")}
                                            aria-hidden="true"
                                        />
                                    ))}
                                </span>
                                <span className="flex items-center gap-2">
                                    <PinnedBadge pinned={r.pinned} />
                                    <span className="flex items-center gap-1 text-xs text-success">
                                        <BadgeCheck className="size-4" aria-hidden="true" />
                                        ซื้อจริง
                                    </span>
                                </span>
                            </div>
                            {r.body && <p>{r.body}</p>}
                            <ReviewReply reply={r.reply} storeName={settings.store.name} />
                            <p className="text-xs text-muted-foreground">
                                {r.product?.name} · {new Date(r.created_at).toLocaleDateString("th-TH")}
                            </p>
                        </li>
                    ))}
                </ul>
            ) : (
                <EmptyState title="ยังไม่มีรีวิว" />
            )}
        </div>
    );
}
