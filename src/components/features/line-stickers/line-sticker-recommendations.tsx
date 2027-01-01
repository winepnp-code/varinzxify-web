"use client";

import { Sticker } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { loadLineStickerRecommendations } from "@/app/actions/line-stickers";
import type { lineStickerApi } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";

type Items = Awaited<ReturnType<typeof lineStickerApi.recommendations>>;

export function LineStickerRecommendations({ productCode }: { productCode: string }) {
    const title = useId();
    const [result, setResult] = useState<{ code: string; items: Items } | null>(null);

    useEffect(() => {
        let current = true;
        void loadLineStickerRecommendations(productCode).then(
            (response) => { if (current && response.ok) setResult({ code: productCode, items: response.data }); },
            () => undefined,
        );
        return () => { current = false; };
    }, [productCode]);

    if (result?.code !== productCode || !result.items.length) return null;

    return (
        <section aria-labelledby={title} className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <h2 id={title} className="font-semibold">สติกเกอร์แนะนำ</h2>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {result.items.map((product) => (
                    <li key={product.product_code} className="min-w-0">
                        <Link href={`/line-stickers?q=${encodeURIComponent(product.product_code)}#line-sticker-checkout`} prefetch={false}
                            className="flex h-full min-w-0 flex-col gap-2 rounded-xl border border-border p-2 transition hover:border-primary focus-visible:outline-2 focus-visible:outline-ring">
                            <div className="grid h-20 place-items-center overflow-hidden rounded-lg bg-muted p-2 text-primary">
                                {product.image_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full min-h-0 object-contain" />
                                ) : <Sticker aria-hidden="true" className="size-6" />}
                            </div>
                            <span className="break-words text-sm font-medium">{product.name}</span>
                            <span className="mt-auto text-sm font-semibold tabular-nums text-primary">{formatTHB(product.price_satang)}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
