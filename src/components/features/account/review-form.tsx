"use client";

import { Star } from "lucide-react";
import { useState, useTransition } from "react";

import { submitReview } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** รีวิว 1–5 ดาว — ได้ดาวสะสมหลังผ่านการตรวจ ไม่ขึ้นกับคะแนนที่ให้ */
export default function ReviewForm({ orderItemId }: { orderItemId: string }) {
    const [rating, setRating] = useState(0);
    const [body, setBody] = useState("");
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const [pending, start] = useTransition();

    if (msg?.ok)
        return (
            <p role="status" className="text-sm text-success">
                {msg.text}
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
                {msg && !msg.ok && (
                    <p role="alert" className="text-sm text-destructive">
                        {msg.text}
                    </p>
                )}
                <Button
                    size="sm"
                    className="w-fit"
                    disabled={!rating || pending}
                    onClick={() =>
                        start(async () => {
                            const res = await submitReview({
                                order_item_id: orderItemId,
                                rating,
                                body: body || undefined,
                            });
                            setMsg(
                                res.ok
                                    ? { ok: true, text: "ขอบคุณสำหรับรีวิว รอตรวจสอบก่อนเผยแพร่" }
                                    : { ok: false, text: res.message },
                            );
                        })
                    }
                >
                    ส่งรีวิว
                </Button>
            </div>
        </details>
    );
}
