import { ExternalLink, ImageIcon, X } from "lucide-react";
import Link from "next/link";

import { LineGiftPrice } from "@/components/features/line-stickers/line-gift-price";
import { LinePreviewGallery } from "@/components/features/line-stickers/line-preview-gallery";
import { LineRowReveal } from "@/components/features/line-stickers/line-row-reveal";
import { LineStickerShop } from "@/components/features/line-stickers/line-sticker-shop";
import { buttonVariants } from "@/components/ui/button";
import type { lineStickerApi } from "@/lib/api/endpoints";

type Catalog = Awaited<ReturnType<typeof lineStickerApi.previews>>;

export function LinePreviewShop({ catalog, kind, item, baseHref, signedIn, reseller }: {
    catalog: Catalog; kind: "theme" | "emoji"; item?: string; baseHref: string;
    signedIn: boolean; reseller: boolean;
}) {
    const { selected } = catalog;
    const itemId = item ?? selected?.id;
    const card = catalog.products.find((product) => product.id === itemId);
    const category = card && "chart" in card ? card.chart : undefined;
    const gift = selected?.id === itemId ? selected ?? card : card;
    const label = kind === "theme" ? "ธีม" : "อิโมจิ";
    return (
        <>
            {kind === "theme" && catalog.products.length > 0 && (
                <p className="text-sm text-muted-foreground">อันดับธีมอ้างอิงจากรายการยอดนิยมของ LINE Store ส่วนจำนวนขายรายธีมไม่ได้เผยแพร่ในแคตตาล็อก</p>
            )}
            {itemId && (
                <section id="line-preview" className="scroll-mt-24 space-y-4 rounded-3xl border border-border bg-card p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-semibold">{gift?.name ?? "เปิดรายละเอียดสินค้าไม่สำเร็จ"}</h2>
                            {category && <p className="mt-1 text-sm font-medium text-primary">{chartLabel(category)}</p>}
                            {selected?.description && <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{selected.description}</p>}
                        </div>
                        <Link href={baseHref} prefetch={false} aria-label="ปิดรายละเอียดสินค้า" className="rounded-lg p-2 hover:bg-muted"><X className="size-5" /></Link>
                    </div>
                    {gift && (
                        <div className="flex flex-wrap gap-2">
                            <a href={`https://store.line.me/${kind === "theme" ? "themeshop" : "emojishop"}/product/${encodeURIComponent(gift.id)}/th`} target="_blank" rel="noreferrer"
                                className={buttonVariants()}>ซื้อใน LINE Store <ExternalLink aria-hidden="true" /></a>
                            {kind === "theme" && <a href={`https://line.me/R/shop/theme/detail?id=${encodeURIComponent(gift.id)}`} target="_blank" rel="noreferrer"
                                className={buttonVariants({ variant: "ghost" })}>เปิดในแอป LINE <ExternalLink aria-hidden="true" /></a>}
                        </div>
                    )}
                    <div className={gift && (selected || gift.image_url) ? "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : undefined}>
                        {gift && (
                            <section aria-labelledby="line-gift-checkout" className="min-w-0 space-y-3 lg:col-start-2 lg:row-start-1">
                                <h3 id="line-gift-checkout" className="font-semibold">ซื้อ{label}ผ่านร้าน</h3>
                                <LineStickerShop key={`${kind}:${gift.id}`} products={[]} signedIn={signedIn} reseller={reseller} query="" canManage={false}
                                    gift={{ kind, product_code: kind === "emoji" ? `emoji-${gift.id}` : gift.id, name: gift.name, returnPath: `${baseHref}&item=${encodeURIComponent(gift.id)}#line-preview` }} />
                            </section>
                        )}
                        {(selected || gift?.image_url) && (
                            <div className="min-w-0 lg:col-start-1 lg:row-start-1">
                                <LinePreviewGallery key={itemId}
                                    images={selected?.images.length ? selected.images : gift?.image_url ? [gift.image_url] : []} theme={kind === "theme"} />
                            </div>
                        )}
                    </div>
                </section>
            )}
            {catalog.products.length ? (
                // แสดงทีละแถว ไม่ใส่ทั้งหน้าในครั้งเดียว → line-row-reveal.tsx
                <LineRowReveal key={baseHref} className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
                    items={catalog.products.map((product) => (
                        <Link key={product.id} href={`${baseHref}&item=${encodeURIComponent(product.id)}#line-preview`} prefetch={false}
                            aria-current={itemId === product.id ? "true" : undefined}
                            className="space-y-2 rounded-2xl border border-border bg-card p-3 transition hover:border-primary aria-[current=true]:border-primary">
                            <div className="grid aspect-square place-items-center overflow-hidden rounded-xl bg-muted">
                                {product.image_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={product.image_url} alt="" loading="lazy" className="size-full object-contain p-2" />
                                ) : <ImageIcon aria-hidden="true" className="size-8 text-muted-foreground" />}
                            </div>
                            <p className="break-words text-sm font-semibold">{product.name}</p>
                            {"chart" in product && product.chart && <p className="text-xs font-medium text-primary">{chartLabel(product.chart)}</p>}
                            {product.author && <p className="truncate text-xs text-muted-foreground">{product.author}</p>}
                            {kind === "theme" && product.price_status === "verify_on_select"
                                ? <span className="text-sm text-muted-foreground">รอยืนยันราคา</span>
                                : <LineGiftPrice price_status={product.price_status} price_satang={product.price_satang} />}
                        </Link>
                    ))} />
            ) : catalog.catalog_available && <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">ไม่พบสินค้าในหมวดนี้</p>}
        </>
    );
}

function chartLabel(chart: { kind: "official" | "creators"; rank: number | null }) {
    const name = chart.kind === "official" ? "ธีมทางการยอดนิยม" : "ธีมครีเอเตอร์ยอดนิยม";
    return chart.rank === null ? name : `อันดับ ${chart.rank} · ${name}`;
}
