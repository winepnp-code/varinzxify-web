import { ExternalLink, Music2, X } from "lucide-react";
import Link from "next/link";

import { LineGiftPrice } from "@/components/features/line-stickers/line-gift-price";
import { LineRowReveal } from "@/components/features/line-stickers/line-row-reveal";
import { LineStickerShop } from "@/components/features/line-stickers/line-sticker-shop";
import { buttonVariants } from "@/components/ui/button";
import type { lineStickerApi } from "@/lib/api/endpoints";

type Catalog = Awaited<ReturnType<typeof lineStickerApi.melodies>>;

export function LineMelodyList({ catalog, searching, item, baseHref, signedIn }: {
    catalog: Catalog; searching: boolean; item?: string; baseHref: string; signedIn: boolean;
}) {
    const selected = catalog.products.find((song) => song.id === item);
    return (
        <section aria-labelledby="melody-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="melody-heading" className="text-xl font-semibold">{searching ? "ผลค้นหาเมโลดี้" : "เมโลดี้แนะนำ"}</h2>
                <a href="https://melody.line.me/" target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
                    ดูทั้งหมดใน LINE MELODY <ExternalLink aria-hidden="true" />
                </a>
            </div>
            {selected && (
                <section id="line-preview" className="scroll-mt-24 space-y-4 rounded-3xl border border-border bg-card p-5" aria-labelledby="line-melody-checkout">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h3 id="line-melody-checkout" className="text-xl font-semibold">{selected.name}</h3>
                            {selected.author && <p className="text-sm text-muted-foreground">{selected.author}</p>}
                        </div>
                        <Link href={baseHref} prefetch={false} aria-label="ปิดรายละเอียดสินค้า" className="rounded-lg p-2 hover:bg-muted"><X className="size-5" /></Link>
                    </div>
                    <LineStickerShop key={selected.product_code} products={[]} signedIn={signedIn} reseller={catalog.reseller} query="" canManage={false}
                        gift={{ kind: "melody", product_code: selected.product_code, name: selected.name, returnPath: `${baseHref}&item=${encodeURIComponent(selected.id)}#line-preview` }} />
                </section>
            )}
            {catalog.products.length ? (
                // แสดงทีละ 12 เพลง (4 แถวของ 3 คอลัมน์) → line-row-reveal.tsx
                <LineRowReveal key={baseHref} as="ul" step={12} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
                    items={catalog.products.map((song) => (
                        <li key={song.id} className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4">
                            <div className="flex items-center gap-3">
                                <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-primary">
                                    {song.image_url ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={song.image_url} alt="" loading="lazy" className="size-full object-cover" />
                                    ) : <Music2 aria-hidden="true" className="size-6" />}
                                </div>
                                <div className="min-w-0">
                                    <h3 className="break-words font-semibold">{song.name}</h3>
                                    {song.author && <p className="break-words text-sm text-muted-foreground">{song.author}</p>}
                                </div>
                            </div>
                            {song.preview_url && <audio controls preload="none" src={song.preview_url} aria-label={`ฟังตัวอย่าง ${song.name}`} className="w-full" />}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <LineGiftPrice price_status={song.price_status} price_satang={song.price_satang} />
                                <Link href={`${baseHref}&item=${encodeURIComponent(song.id)}#line-preview`} prefetch={false}
                                    aria-current={selected?.id === song.id ? "true" : undefined} className={buttonVariants({ size: "sm" })}>เลือกเพลง</Link>
                            </div>
                            <a href={`https://melody.line.me/songs/${song.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                                เปิดใน LINE MELODY <ExternalLink aria-hidden="true" className="size-4" />
                            </a>
                        </li>
                    ))} />
            ) : (
                <p role="status" className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
                    {catalog.catalog_available ? "ไม่พบเมโลดี้ ลองค้นหาชื่อเพลงหรือศิลปิน" : "โหลดรายการเมโลดี้ไม่สำเร็จ ลองใหม่หรือเปิด LINE MELODY"}
                </p>
            )}
        </section>
    );
}
