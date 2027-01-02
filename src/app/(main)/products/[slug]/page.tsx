import { ShieldCheck, Star, Zap } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { PairSection } from "@/components/features/pair-deals/pair-section";
import PackagePicker from "@/components/features/products/package-picker";
import { ProductFaq, ProductReviews } from "@/components/features/products/product-help";
import { imageUrl, ProductGrid } from "@/components/features/products/product-card";
import { Badge } from "@/components/ui/badge";
import { HotBadge, isHot } from "@/components/ui/hot-badge";
import { topupCompany } from "@/components/features/game-topup/app-icons";
import { ProviderArt } from "@/components/features/game-topup/provider-art";
import { ProductLogo } from "@/components/ui/product-logo";
import { getBalance } from "@/lib/account-profile";
import { ApiError, hasAccessToken } from "@/lib/api/client";
import { loadAgentPrices, withAgentPrices } from "@/lib/agent-prices";
import { premiumApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { channelOn } from "@/lib/channels";
import { demoMode, getHomeShelves, getProduct, getSettings } from "@/lib/data";
import type { ProductListItem } from "@api/modules/products";

type Params = Promise<{ slug: string }>;

async function ProductRecommendations({ currentId }: { currentId: string }) {
    const shelves = await getHomeShelves().catch((error: unknown) => {
        if (error instanceof ApiError) return null;
        throw error;
    });
    if (!shelves) return null;

    const recommended = new Map<string, ProductListItem>();
    for (const item of [...shelves.clearance, ...shelves.specialOffers]) {
        if (
            item.id === currentId ||
            item.status !== "active" ||
            item.from_price_satang === null ||
            recommended.has(item.id)
        ) {
            continue;
        }
        recommended.set(item.id, item);
        if (recommended.size === 4) break;
    }
    if (!recommended.size) return null;

    return (
        <section
            aria-labelledby="product-recommendations"
            className="min-w-0 border-t border-border pt-6 lg:col-span-2 lg:pt-8"
        >
            <h2 id="product-recommendations" className="mb-4 text-xl sm:text-2xl">
                สินค้าแนะนำ
            </h2>
            <ProductGrid products={[...recommended.values()]} />
        </section>
    );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
    const product = await getProduct((await params).slug);
    if (!product) return {};
    return {
        title: product.name,
        description: product.short_description ?? undefined,
        alternates: { canonical: `/products/${product.slug}` },
        openGraph: { images: product.images[0] ? [imageUrl(product.images[0].storage_path)] : undefined },
    };
}

export default async function ProductPage({ params }: { params: Params }) {
    // ข้อมูลของคนที่ล็อกอินเริ่มโหลดพร้อมสินค้า (ไม่ต่อคิวกัน) ใช้คำขอเดียวกับหัวเว็บ
    const member = demoMode ? null : Promise.all([getActor().catch(() => null), getBalance()]);
    const [product, settings] = await Promise.all([getProduct((await params).slug), getSettings()]);
    if (!product) notFound();
    // ฟอนต์มีหน้าของตัวเอง (ทดลองพิมพ์ + ใบอนุญาต) เมื่อเปิดช่องทางฟอนต์ → app/(main)/fonts/[slug]
    if (product.kind === "font" && channelOn(settings, "fonts")) redirect(`/fonts/${product.slug}`);
    // Robux ต้องตรวจชื่อผู้รับก่อนจ่าย จึงซื้อที่หน้าของตัวเองเท่านั้น → app/(main)/games/robux
    if (product.slug === "topup-robux") redirect("/games/robux");
    // แพ็กเกจแบบพรีเมียม (ซื้อทันทีด้วยยอดเงิน) + ยอดเงินของคนที่ล็อกอิน → API premium/*, /wallet
    // ราคาของคนนี้ (ตัวแทน = ราคาตัวแทน + โควตา · VIP = ส่วนลด) → API GET /premium/products/:id/me
    //   แอป (ส่วนใหญ่ของสินค้าแบบพรีเมียม) ถามพร้อมกัน · ชนิดอื่นถามต่อเมื่อรู้ว่ามีแพ็กเกจพรีเมียม ไม่เรียก API เปล่า
    const myPrices = async (base?: Promise<unknown[]>) =>
        (await hasAccessToken()) && (!base || (await base).length) ? premiumApi.myPrices(product.id) : [];
    const packages = demoMode ? Promise.resolve([]) : premiumApi.product(product.id).catch(() => []);
    const [premiumBase, mine, [actor, wallet]] = member
        ? await Promise.all([
              packages,
              myPrices(product.kind === "app" ? undefined : packages).catch(() => []),
              member,
              loadAgentPrices(product.id), // เริ่มโหลดไว้ก่อน withAgentPrices ด้านล่างใช้
          ])
        : [[], [], [null, null] as const];
    const premium = premiumBase.map((p) => ({ ...p, my: mine.find((m) => m.variant_id === p.variant_id) ?? null }));
    const balance = actor && premium.length ? wallet : null;

    // แพ็กเกจที่ซื้อผ่านตะกร้า: ตัวแทนเห็นราคาตัวแทน (แอปพรีเมียมแสดงราคาของตัวเองในปุ่มซื้ออยู่แล้ว)
    const viaCart = demoMode
        ? []
        : await withAgentPrices(product.id, product.variants.filter((v) => !premium.some((p) => p.variant_id === v.id)), (v) => v.id);
    const variants = product.variants.map((v) => viaCart.find((c) => c.id === v.id) ?? v);

    const company = topupCompany(product); // เกม/บัตรเติมเงินที่ไม่มีรูป → รูปเกมชุดเดียวกับหน้า /games
    const prices = product.variants.map((v) => v.sale_price_satang);
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.short_description ?? undefined,
        category: product.category?.name,
        ...(product.rating_count > 0 && {
            aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: product.rating_avg,
                reviewCount: product.rating_count,
            },
        }),
        offers: {
            "@type": "AggregateOffer",
            priceCurrency: "THB",
            lowPrice: Math.min(...prices) / 100,
            highPrice: Math.max(...prices) / 100,
            availability: product.status === "active" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
    };

    return (
        <div className="container-page grid gap-8 pb-12 pt-6 lg:grid-cols-[1fr_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:pt-10">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
            />
            <div className="min-w-0">
                <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-pastel-lavender">
                    {product.images[0] ? (
                        <Image
                            src={imageUrl(product.images[0].storage_path)}
                            alt={product.images[0].alt ?? product.name}
                            fill
                            priority
                            sizes="(min-width:1024px) 560px, 100vw"
                            className="object-cover"
                        />
                    ) : company ? (
                        <ProviderArt company={company} name={product.name} />
                    ) : (
                        // ไม่มีรูป → โลโก้แอป/ไอคอนหมวด (ui/product-logo.tsx)
                        <span className="absolute inset-0 grid place-items-center">
                            <ProductLogo icon={product.icon} categoryIcon={product.category?.icon} className="size-28" />
                        </span>
                    )}
                </div>
            </div>

            <div className="flex min-w-0 flex-col gap-5 lg:row-span-2">
                <div className="flex flex-col gap-2">
                    <p className="text-sm text-muted-foreground">{product.category?.name}</p>
                    <h1 className="flex flex-wrap items-center gap-x-2 text-3xl sm:text-4xl">
                        {product.name}
                        {/* ป้าย HOT ลูกไฟ (ขายถึงเกณฑ์ + ยังไม่หมด) ← ui/hot-badge.tsx */}
                        {isHot(product) && <HotBadge className="w-20 sm:w-24" />}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        {product.rating_count > 0 && (
                            // กดแล้วเลื่อนลงไปส่วนรีวิวใต้ปุ่มซื้อ (product-help.tsx)
                            <Link
                                href="#reviews"
                                className="flex items-center gap-1 underline-offset-4 hover:text-foreground hover:underline"
                            >
                                <Star className="size-4 fill-current text-warning" aria-hidden="true" />
                                {product.rating_avg.toFixed(1)} ({product.rating_count} รีวิว)
                            </Link>
                        )}
                        {settings.product_display.show_sold && product.sold_count > 0 && (
                            <span>ขายแล้ว {product.sold_count.toLocaleString("th-TH")}</span>
                        )}
                    </div>
                </div>

                {product.kind === "font" ? (
                    <p className="rounded-xl bg-muted p-3 text-sm">จัดส่งทางอีเมลภายใน 24 ชั่วโมงหลังชำระเงิน</p>
                ) : <ul className="flex flex-wrap gap-2">
                    {/* ทุกแพ็กเกจเป็นแบบร้านส่งเอง = ไม่บอกว่าส่งอัตโนมัติ */}
                    {variants.some((v) => v.delivery_mode !== "manual") && (
                        <li>
                            <Badge tone="mint">
                                <Zap className="size-3.5" aria-hidden="true" />
                                ส่งอัตโนมัติ
                            </Badge>
                        </li>
                    )}
                    <li>
                        <Badge tone="lavender">
                            <ShieldCheck className="size-3.5" aria-hidden="true" />
                            มีประกัน
                        </Badge>
                    </li>
                </ul>}

                <PackagePicker
                    requiresUid={product.requires_uid}
                    productSlug={product.slug}
                    showStock={settings.product_display.show_stock}
                    premium={premium}
                    balance={balance}
                    loggedIn={Boolean(actor)}
                    variants={variants.map((v) => ({
                        id: v.id,
                        name: v.name,
                        account_type: v.account_type,
                        duration_days: v.duration_days,
                        devices: v.devices,
                        warranty: v.warranty,
                        sale_price_satang: v.sale_price_satang,
                        original_price_satang: v.original_price_satang,
                        sale_type: v.sale_type ?? "instant",
                        lead_days_min: v.lead_days_min ?? null,
                        lead_days_max: v.lead_days_max ?? null,
                        available: v.available,
                        delivery_mode: v.delivery_mode,
                        delivery_login_required: v.delivery_login_required,
                        provider_available: v.provider_available,
                        provider_requires_server: v.provider_requires_server,
                        // ของค้างสต๊อกที่ระบบดันขาย (ราคาลดแล้วใน sale_price ← api products/clearance.ts) · ร้านส่งเอง = ไม่ขึ้นป้าย "พร้อมส่งทันที"
                        clearance_badge: v.clearance && v.delivery_mode !== "manual" ? (product.clearance_badge ?? null) : null,
                    }))}
                />

                {/* โปรซื้อคู่ที่มีแอปนี้ (components/features/pair-deals) */}
                {premium.length > 0 && (
                    <Suspense fallback={null}>
                        <PairSection product={product.id} limit={2} more="/promotions#pairs" narrow />
                    </Suspense>
                )}

                {/* คำถามที่พบบ่อย ใต้ปุ่มซื้อ (components/features/products/product-help.tsx) */}
                <ProductFaq />

                {product.description && (
                    <section aria-labelledby="desc" className="rounded-xl bg-muted/50 p-5">
                        <h2 id="desc" className="mb-2 text-lg">
                            {product.kind === "font" ? "รายละเอียดและสิทธิ์ใช้งาน" : "รายละเอียด"}
                        </h2>
                        <p className="whitespace-pre-line text-[15px] text-muted-foreground">{product.description}</p>
                    </section>
                )}
            </div>

            <div className="flex min-w-0 flex-col gap-5">
                {/* รีวิว มือถืออยู่ใต้คำถาม · จอคอมอยู่ใต้รูป สองฝั่งจะได้สูงใกล้กัน (components/features/products/product-help.tsx) */}
                <ProductReviews
                    productId={product.id}
                    slug={product.slug}
                    ratingAvg={product.rating_avg}
                    ratingCount={product.rating_count}
                />
            </div>

            <Suspense fallback={null}>
                <ProductRecommendations currentId={product.id} />
            </Suspense>
        </div>
    );
}
