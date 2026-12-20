import { FileType2, MonitorSmartphone } from "lucide-react";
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
import { imageUrl } from "@/components/features/products/product-card";
import { ProductReviews } from "@/components/features/products/product-help";
import { ApiError } from "@/lib/api/client";
import { fontApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { requireChannel } from "@/lib/feature-guard";
import { familyBg } from "@/lib/fonts";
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
        description: p.short_description ?? `ทดลองพิมพ์ฟอนต์ ${p.name} ฟรี ซื้อแล้วโหลดได้ทันทีพร้อมใบรับรองสิทธิ์`,
        alternates: { canonical: `/fonts/${p.slug}` },
        openGraph: { images: p.images[0] ? [imageUrl(p.images[0].storage_path)] : undefined },
    };
}

/**
 * หน้าฟอนต์ / ชุดฟอนต์ (แบบร้านฟอนต์ไทย): ป้ายเครือ · ทดลองพิมพ์ · ตัวอย่างอักษร · รายละเอียดไฟล์ · เลือกใบอนุญาต · ฟอนต์อื่นในเครือ
 * ซื้อผ่านตะกร้าเดิม (license-picker.tsx) · ช่องทางฟอนต์ปิด = 404
 */
export default async function FontPage({ params }: { params: Params }) {
    await requireChannel("fonts");
    const { slug } = await params;
    const [font, actor] = await Promise.all([load(slug), getActor().catch(() => null)]);
    if (!font) notFound();
    const p = font.product;
    // "Photoshop, Word, ฯลฯ" → ชิปทีละแอป (lib/fonts.ts)
    const apps = font.compatible_apps.split(",").map((a) => a.trim()).filter(Boolean);

    return (
        <div className="container-page flex flex-col gap-10 pb-14 pt-8">
            <header className="flex flex-col items-center gap-4 text-center">
                {font.family && (
                    <Link
                        href={`/fonts?family=${encodeURIComponent(font.family.slug)}`}
                        className={cn(
                            "rounded-xl border-2 border-foreground px-4 py-1 text-sm font-semibold hover:underline",
                            familyBg(font.family.color),
                        )}
                    >
                        เครือ {font.family.name}
                    </Link>
                )}
                <h1 className="text-3xl sm:text-5xl">{p.name}</h1>
                {p.short_description && <p className="max-w-2xl text-muted-foreground">{p.short_description}</p>}
                {font.tags.length > 0 && (
                    <ul className="flex flex-wrap justify-center gap-2">
                        {font.tags.map((t) => (
                            <li key={t}>
                                <Link
                                    href={`/fonts?tag=${encodeURIComponent(t)}`}
                                    className="rounded-full bg-muted px-3 py-1 text-xs font-medium hover:bg-pastel-pink"
                                >
                                    #{t}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </header>

            {font.is_bundle ? (
                <BundleFonts fonts={font.bundle_fonts} />
            ) : (
                <FontTester previewPath={font.preview_path} weights={font.preview_weights} sample={font.sample_text} />
            )}

            {p.images.length > 0 && (
                <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
                    {p.images.map((im, i) => (
                        <div
                            key={im.storage_path}
                            className="relative aspect-square w-72 shrink-0 snap-start overflow-hidden rounded-[1.75rem] border-[3px] border-foreground bg-card sm:w-80"
                        >
                            <Image
                                src={imageUrl(im.storage_path)}
                                alt={im.alt ?? `ตัวอย่างฟอนต์ ${p.name} ภาพที่ ${i + 1}`}
                                fill
                                sizes="320px"
                                className="object-cover"
                                priority={i === 0}
                            />
                        </div>
                    ))}
                </div>
            )}

            {!font.is_bundle && font.preview_path && <GlyphGrid previewPath={font.preview_path} />}

            <div className="grid gap-10 lg:grid-cols-[2fr_3fr]">
                <section aria-labelledby="font-details" className="space-y-3">
                    <h2 id="font-details" className="text-2xl">
                        📝 รายละเอียด
                    </h2>
                    <dl className="divide-y-2 divide-dashed divide-border rounded-[1.75rem] border-[3px] border-foreground bg-card px-6">
                        <div className="flex items-center justify-between gap-4 py-4">
                            <dt className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                                <FileType2 className="size-4" aria-hidden="true" />
                                รูปแบบไฟล์
                            </dt>
                            <dd className="text-right font-bold">{font.file_format}</dd>
                        </div>
                        {/* แอปที่ใช้ได้: แอดมินติ๊กเลือกที่หลังบ้าน (admin/font-setup.tsx) → แสดงเป็นชิป · ไม่ได้เลือก = ซ่อนแถว */}
                        {apps.length > 0 && (
                            <div className="flex items-start justify-between gap-4 py-4">
                                <dt className="flex shrink-0 items-center gap-2 pt-1 text-sm font-semibold text-muted-foreground">
                                    <MonitorSmartphone className="size-4" aria-hidden="true" />
                                    ใช้งานได้กับ
                                </dt>
                                <dd>
                                    <ul className="flex flex-wrap justify-end gap-1.5">
                                        {apps.map((app) => (
                                            <li
                                                key={app}
                                                className="rounded-full border-2 border-foreground bg-muted px-2.5 py-0.5 text-sm font-bold"
                                            >
                                                {app}
                                            </li>
                                        ))}
                                    </ul>
                                </dd>
                            </div>
                        )}
                        {font.is_bundle && (
                            <div className="flex items-center justify-between gap-4 py-4">
                                <dt className="text-sm font-semibold text-muted-foreground">จำนวนฟอนต์</dt>
                                <dd className="font-bold">{font.bundle_fonts.length} ฟอนต์ (ได้ใบอนุญาตทุกฟอนต์)</dd>
                            </div>
                        )}
                    </dl>
                    {p.description && (
                        <div className="whitespace-pre-line rounded-[1.75rem] bg-muted/60 p-6 text-sm leading-relaxed">
                            {p.description}
                        </div>
                    )}
                </section>

                <section aria-labelledby="font-licenses" className="space-y-3">
                    <h2 id="font-licenses" className="text-2xl">
                        🔒 เลือกประเภทใบอนุญาต
                    </h2>
                    <LicensePicker licenses={font.licenses} slug={p.slug} signedIn={Boolean(actor)} />
                    {/* โปรจับคู่/ซื้อครบ N ฟอนต์ ที่ฟอนต์นี้ร่วมได้ (เฉพาะหน้าร้านฟอนต์) */}
                    <FontDeals deals={font.deals} compact />
                </section>
            </div>

            {font.in_bundles.length > 0 && <Rail title="ชุดที่มีฟอนต์นี้ (คุ้มกว่า)" fonts={font.in_bundles} />}
            {font.family && font.family_fonts.length > 0 && (
                <Rail title={`ฟอนต์อื่นในเครือ ${font.family.name}`} fonts={font.family_fonts} />
            )}

            <ProductReviews productId={p.id} slug={p.slug} ratingAvg={p.rating_avg} ratingCount={p.rating_count} />
        </div>
    );
}

/** แถวการ์ดฟอนต์เลื่อนแนวนอน */
function Rail({ title, fonts }: { title: string; fonts: Parameters<typeof FontCard>[0]["font"][] }) {
    return (
        <section className="space-y-4 border-t-2 border-border pt-8">
            <h2 className="text-2xl">{title}</h2>
            <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3">
                {fonts.map((f) => (
                    <FontCard key={f.id} font={f} className="w-64 shrink-0 snap-start" />
                ))}
            </div>
        </section>
    );
}
