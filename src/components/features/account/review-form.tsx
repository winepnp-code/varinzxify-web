"use client";

import { Star } from "lucide-react";
import { useState, useTransition } from "react";

import { submitReview } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** รีวิว 1–5 ดาว — ได้ดาวสะสมหลังผ่านการตรวจ ไม่ขึ้นกับคะแนนที่ให้ */
export default function ReviewForm({ orderItemId }: { orderItemId: string }) {
    const [rating, setRating] = useState(0);
    const [body, setBody] = useState("");
    const [pending, start] = useTransition();
    const [done, setDone] = useState(false);

    // ส่งแล้ว: แทนฟอร์มด้วยข้อความถาวร (ไม่ให้ส่งซ้ำ)
    if (done)
        return (
            <p role="status" className="text-sm text-success">
                ขอบคุณสำหรับรีวิว รอตรวจสอบก่อนเผยแพร่
            </p>
        );
    return (
        <details className="rounded-xl bg-muted/40 p-4">
            <summary className="cursor-pointer text-sm font-medium">เขียนรีวิว</summary>
            <div className="mt-3 flex flex-col gap-3">
                <div role="radiogroup" aria-label="ให้คะแนน" className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                        <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={rating === n}
                            aria-label={`${n} ดาว`}
                            onClick={() => setRating(n)}
                            className="grid size-10 place-items-center rounded-full hover:bg-card"
                        >
                            <Star
                                className={cn("size-6 text-warning", n <= rating && "fill-current")}
                                aria-hidden="true"
                            />
                        </button>
                    ))}
                </div>
                <Textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    maxLength={1000}
                    placeholder="เล่าประสบการณ์การใช้งาน (ไม่บังคับ)"
                    rows={3}
                />
                <Button
                    size="sm"
                    className="w-fit"
                    loading={pending}
                    disabled={!rating}
                    onClick={() =>
                        start(async () => {
                            const res = await submitReview({
                                order_item_id: orderItemId,
                                rating,
                                body: body || undefined,
                            });
                            if (toast.result(res, "ส่งรีวิวแล้ว")) setDone(true);
                        })
                    }
                >
                    ส่งรีวิว
                </Button>
            </div>
        </details>
    );
}
