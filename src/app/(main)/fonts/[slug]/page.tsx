import { FileType2, MonitorSmartphone, Star } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BundleFonts } from "@/components/features/fonts/bundle-fonts";
import { FontCard } from "@/components/features/fonts/font-card";
import { FontDeals } from "@/components/features/fonts/font-deals";
import { FontTester, GlyphGrid } from "@/components/features/fonts/font-tester";
import { LicensePicker } from "@/components/features/fonts/license-picker";
import PackagePicker from "@/components/features/products/package-picker";
import { imageUrl } from "@/components/features/products/product-card";
import { ProductReviews } from "@/components/features/products/product-help";
import { ApiError } from "@/lib/api/client";
import { withAgentPrices } from "@/lib/agent-prices";
import { fontApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";
import { familyBg, familyLabel } from "@/lib/fonts";
import { cn } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

// ดึงครั้งเดียวต่อคำขอ (ใช้ทั้ง metadata และหน้า) → API GET /fonts/items/:slug (varinzxify-api/src/modules/fonts)
const load = cache(async (slug: string) => {
    try {
        return await fontApi.detail(slug);
    } catch (err) {
        if (err instanceof ApiError && (err.status === 404 || err.status === 403)) return null;
        throw err;
    }
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const font = await load((await params).slug);
    if (!font) return {};
    const p = font.product;
    return {
        title: `${p.name} · ฟอนต์`,
        description: p.short_description ?? (font.email_variant_ids?.length
            ? `ทดลองพิมพ์ฟอนต์ ${p.name} ฟรี รับไฟล์ทางอีเมลภายใน 24 ชั่วโมงหลังชำระเงิน`
            : `ทดลองพิมพ์ฟอนต์ ${p.name} ฟรี ซื้อแล้วโหลดได้ทันทีพร้อมใบรับรองสิทธิ์`),
        alternates: { canonical: `/fonts/${p.slug}` },
        openGraph: { images: p.images[0] ? [imageUrl(p.images[0].storage_path)] : undefined },
    };
}

/**
 * หน้าฟอนต์ / ชุดฟอนต์ (แบบร้านฟอนต์ไทย): ป้ายเครือ · ทดลองพิมพ์ · ตัวอย่างอักษร · รายละเอียดไฟล์ · เลือกใบอนุญาต · ฟอนต์อื่นในเครือ
 * ซื้อผ่านตะกร้าเดิม (license-picker.tsx) · ช่องทางฟอนต์ปิด = 404
 */
export default async function FontPage({ params }: { params: Params }) {
    const settings = await requireChannel("fonts");
    const { slug } = await params;
    const [font, actor] = await Promise.all([load(slug), getActor().catch(() => null)]);
    if (!font) notFound();
    const p = font.product;
    // ตัวแทนเห็นราคาตัวแทน (ตรงกับตะกร้าและยอดที่ตัดจริง) ← lib/agent-prices.ts
    const [licenses, emailVariants] = await Promise.all([
        withAgentPrices(p.id, font.licenses, (l) => l.variant_id),
        withAgentPrices(p.id, p.variants.filter((v) => font.email_variant_ids?.includes(v.id)), (v) => v.id),
    ]);
    // "Photoshop, Word, ฯลฯ" → ชิปทีละแอป (lib/fonts.ts)
    const apps = font.compatible_apps.split(",").map((a) => a.trim()).filter(Boolean);

    return (
        <div className="container-page flex flex-col gap-12 pb-12 pt-6 lg:pt-10">
            {/*
              โครงเดียวกับหน้าสินค้าทั่วไป (products/[slug]/page.tsx): ซ้าย = "ตัวสินค้า" (กล่องทดลองพิมพ์) · ขวา = ชื่อ + ซื้อ (ติดจอตอนเลื่อน)
              มือถือเรียง: ชื่อ → ทดลองพิมพ์ → เลือกใบอนุญาต → รูป/ตัวอักษร/รายละเอียด
            */}
            <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
                <header className="flex flex-col gap-2 lg:col-start-2 lg:row-start-1">
                    {font.family && (
                        <Link
                            href={`/fonts?family=${encodeURIComponent(font.family.slug)}`}
                            className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
                        >
                            <span className={cn("size-2.5 rounded-full", familyBg(font.family.color))} aria-hidden="true" />
                            {familyLabel(font.family.name)}
                        </Link>
                    )}
                    <h1 className="text-3xl sm:text-4xl">{p.name}</h1>
                    {p.rating_count > 0 && (
                        <Link
                            href="#reviews"
                            className="flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                        >
                            <Star className="size-4 fill-current text-warning" aria-hidden="true" />
                            {p.rating_avg.toFixed(1)} ({p.rating_count} รีวิว)
                        </Link>
                    )}
                    {p.short_description && <p className="text-muted-foreground">{p.short_description}</p>}
                    {font.tags.length > 0 && (
                        <ul className="flex flex-wrap gap-1.5 pt-1">
                            {font.tags.map((t) => (
                                <li key={t}>
                                    <Link
                                        href={`/fonts?tag=${encodeURIComponent(t)}`}
                                        className="inline-flex rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-pastel-lavender hover:text-foreground"
                                    >
                                        #{t}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </header>

                <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
                    {font.is_bundle ? (
                        <BundleFonts fonts={font.bundle_fonts} />
                    ) : (
                        <FontTester previewPath={font.preview_path} weights={font.preview_weights} sample={font.sample_text} />
                    )}
                </div>

                {/* เลือกใบอนุญาต + โปรที่ร่วมได้ · จอใหญ่ติดขอบบนตอนเลื่อน */}
                <aside aria-labelledby="font-licenses" className="lg:col-start-2 lg:row-span-2 lg:row-start-2">
                    <div className="flex flex-col gap-4 lg:sticky lg:top-24">
                        <h2 id="font-licenses" className="text-xl">
                            {emailVariants.length ? "รับฟอนต์ทางอีเมล" : "เลือกประเภทใบอนุญาต"}
                        </h2>
                        {emailVariants.length ? (
                            <>
                                <p className="text-sm text-muted-foreground">
                                    ร้านจะส่งไฟล์ไปที่อีเมลที่ระบุในหน้าชำระเงินภายใน 24 ชั่วโมงหลังชำระเงิน
                                </p>
                                <PackagePicker
                                    variants={emailVariants}
                                    productSlug={p.slug}
                                    requiresUid={p.requires_uid}
                                    showStock={settings.product_display.show_stock}
                                    loggedIn={Boolean(actor)}
                                />
                            </>
                        ) : (
                            <LicensePicker licenses={licenses} slug={p.slug} signedIn={Boolean(actor)} />
                        )}
                        {/* โปรจับคู่/ซื้อครบ N ฟอนต์ ที่ฟอนต์นี้ร่วมได้ (เฉพาะหน้าร้านฟอนต์) */}
                        <FontDeals deals={font.deals} flashSaleEndsAt={font.flash_sale_ends_at} compact />
                    </div>
                </aside>

                <div className="flex min-w-0 flex-col gap-10 lg:col-start-1 lg:row-start-3">
                    {p.images.length > 0 && (
                        <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
                            {p.images.map((im, i) => (
                                <div
                                    key={im.storage_path}
                                    className="relative aspect-square w-64 shrink-0 snap-start overflow-hidden rounded-2xl bg-pastel-lavender sm:w-72"
                                >
                                    <Image
                                        src={imageUrl(im.storage_path)}
                                        alt={im.alt ?? `ตัวอย่างฟอนต์ ${p.name} ภาพที่ ${i + 1}`}
                                        fill
                                        sizes="288px"
                                        className="object-cover"
                                        priority={i === 0}
                                    />
                                </div>
                            ))}
                        </div>
                    )}

                    {!font.is_bundle && font.preview_path && <GlyphGrid previewPath={font.preview_path} />}

                    <section aria-labelledby="font-details">
                        <h2 id="font-details" className="mb-4 text-2xl sm:text-[1.7rem]">
                            รายละเอียด
                        </h2>
                        <dl className="divide-y divide-border rounded-2xl border border-border bg-card px-5">
                            <div className="flex items-center justify-between gap-4 py-3.5">
                                <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <FileType2 className="size-4" aria-hidden="true" />
                                    รูปแบบไฟล์
                                </dt>
                                <dd className="text-right font-semibold">{font.file_format}</dd>
                            </div>
                            {/* แอปที่ใช้ได้: แอดมินติ๊กเลือกที่หลังบ้าน (admin/font-setup.tsx) → แสดงเป็นชิป · ไม่ได้เลือก = ซ่อนแถว */}
                            {apps.length > 0 && (
                                <div className="flex items-start justify-between gap-4 py-3.5">
                                    <dt className="flex shrink-0 items-center gap-2 pt-0.5 text-sm text-muted-foreground">
                                        <MonitorSmartphone className="size-4" aria-hidden="true" />
                                        ใช้งานได้กับ
                                    </dt>
                                    <dd>
                                        <ul className="flex flex-wrap justify-end gap-1.5">
                                            {apps.map((app) => (
                                                <li
                                                    key={app}
                                                    className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium"
                                                >
                                                    {app}
                                                </li>
                                            ))}
                                        </ul>
                                    </dd>
                                </div>
                            )}
                            {font.is_bundle && (
                                <div className="flex items-center justify-between gap-4 py-3.5">
                                    <dt className="text-sm text-muted-foreground">จำนวนฟอนต์</dt>
                                    <dd className="text-right font-semibold">
                                        {font.bundle_fonts.length} ฟอนต์ (ได้ใบอนุญาตทุกฟอนต์)
                                    </dd>
                                </div>
                            )}
                        </dl>
                        {p.description && (
                            <div className="mt-4 whitespace-pre-line rounded-2xl bg-muted/60 p-5 text-sm leading-relaxed">
                                {p.description}
                            </div>
                        )}
                    </section>
                </div>
            </div>

            {font.in_bundles.length > 0 && <Rail title="ชุดที่มีฟอนต์นี้ (คุ้มกว่า)" fonts={font.in_bundles} />}
            {font.family && font.family_fonts.length > 0 && (
                <Rail title={`ฟอนต์อื่นใน${familyLabel(font.family.name)}`} fonts={font.family_fonts} />
            )}

            <ProductReviews productId={p.id} slug={p.slug} ratingAvg={p.rating_avg} ratingCount={p.rating_count} />
        </div>
    );
}

/** แถวการ์ดฟอนต์เลื่อนแนวนอน (หัวข้อขนาดเดียวกับ home/section-heading.tsx) */
function Rail({ title, fonts }: { title: string; fonts: Parameters<typeof FontCard>[0]["font"][] }) {
    return (
        <section className="border-t border-border pt-8">
            <h2 className="mb-4 text-2xl sm:text-[1.7rem]">{title}</h2>
            <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3">
                {fonts.map((f) => (
                    <FontCard key={f.id} font={f} className="w-64 shrink-0 snap-start" />
                ))}
            </div>
        </section>
    );
}
