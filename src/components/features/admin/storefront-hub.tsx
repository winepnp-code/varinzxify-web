import {
    ArrowDownRight,
    ExternalLink,
} from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";

import { AdminPreview } from "@/components/features/admin/admin-preview";
import BannerArtwork from "@/components/features/home/banner-artwork";
import { buttonVariants } from "@/components/ui/button";
import { homeChannel } from "@/lib/channels";
import { getContent, getSections, getSettings } from "@/lib/data";
import { publicImageUrl } from "@/lib/storage-url";
import { surfaceTheme, themeVars } from "@/lib/theme";

/* ศูนย์จัดการหน้าร้าน ที่ /admin/settings/store (app/admin/settings/[key]/page.tsx)
 * ซ้าย: พรีวิวหน้าร้านจากค่าที่บันทึกแล้ว · ขวา: ขั้นตอนแนะนำ · เรื่องอื่นของหน้าร้านอยู่ในเมนูซ้าย หมวดหน้าร้าน */

export default async function StorefrontHub() {
    const [settings, content, sections] = await Promise.all([getSettings(), getContent(), getSections()]);
    const redirect = homeChannel(settings);
    const hero = content.banners.find((banner) => banner.placement === "hero");
    const promo = content.banners.find((banner) => banner.placement === "promo");
    const showsHero = sections.some((section) => section.key === "hero" && section.enabled);
    const showsPromo = sections.some((section) => section.key === "promo_banner" && section.enabled);
    const logo = publicImageUrl(settings.store.logo_path);

    return (
        <div className="mb-8 space-y-6">
            <div className="grid items-start gap-4 lg:grid-cols-[1.35fr_1fr]">
                <AdminPreview title="ตัวอย่างหน้าร้านที่บันทึกแล้ว" caption="ดูชื่อร้าน สีธีม ข้อความ และปลายทางปุ่มหลัก">
                    <div
                        style={themeVars(surfaceTheme(settings.theme, "store")) as CSSProperties}
                        className="overflow-hidden rounded-xl border border-border bg-background text-foreground"
                    >
                        <div className="flex items-center gap-3 border-b border-border bg-card p-3">
                            {logo && (
                                // eslint-disable-next-line @next/next/no-img-element -- โลโก้ย่อแล้วตอนอัปโหลด
                                <img
                                    src={logo}
                                    alt=""
                                    width={32}
                                    height={32}
                                    className="size-8 rounded-lg object-contain"
                                />
                            )}
                            <div className="min-w-0">
                                <p className="break-words font-semibold">{settings.store.name}</p>
                                <p className="break-words text-xs text-muted-foreground">{settings.store.tagline}</p>
                            </div>
                        </div>
                        <div className="space-y-2 p-3">
                            {settings.maintenance?.enabled ? (
                                <p className="rounded-lg bg-secondary p-3 text-sm">เปิดโหมดปิดปรับปรุงอยู่</p>
                            ) : redirect ? (
                                <p className="rounded-lg bg-secondary p-3 text-sm">หน้าแรกเปิดไปที่ {redirect.label}</p>
                            ) : (
                                <>
                                    {showsHero ? (
                                        <div className="space-y-2 rounded-lg bg-secondary p-3">
                                            <p className="break-words font-semibold">
                                                {hero?.title ?? settings.home_text.hero_title}
                                            </p>
                                            <p className="break-words text-xs text-secondary-foreground">
                                                {hero?.subtitle ?? settings.home_text.hero_subtitle}
                                            </p>
                                            <BannerArtwork
                                                path={hero?.image_path}
                                                sizes="(min-width: 1024px) 520px, 90vw"
                                            />
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">
                                                    เลือกซื้อเลย
                                                </span>
                                                <span className="break-all text-xs text-muted-foreground">
                                                    {hero?.link ?? "/products"}
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">ซ่อนแบนเนอร์หลักอยู่</p>
                                    )}
                                    {showsPromo && promo && (
                                        <div className="rounded-lg bg-accent p-3">
                                            <p className="break-words text-sm font-medium">{promo.title}</p>
                                            <BannerArtwork
                                                path={promo.image_path}
                                                sizes="(min-width: 1024px) 520px, 90vw"
                                                className="my-2"
                                            />
                                            <p className="break-all text-xs text-muted-foreground">
                                                {promo.link ?? "/promotions"}
                                            </p>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </AdminPreview>
                <section className="space-y-3 rounded-xl border border-border bg-card p-4">
                    <h2 className="font-medium">แนะนำให้เริ่มจากตรงนี้</h2>
                    <ol className="list-decimal space-y-2 ps-5 text-sm text-muted-foreground">
                        <li>ใส่ชื่อร้าน คำโปรย และโลโก้ให้คนจำร้านได้</li>
                        <li>
                            ทำแบนเนอร์หนึ่งเรื่องต่อหนึ่งปุ่ม เช่น «ดูโปรเดือนนี้» พาไปหน้า <code>/promotions</code>
                        </li>
                        <li>เช็กลิงก์ติดต่อและลองกดจากหน้าร้านก่อนแชร์</li>
                    </ol>
                    <div className="flex flex-wrap gap-2">
                        <a href="#store-identity" className={buttonVariants({ size: "sm" })}>
                            แก้ชื่อและโลโก้ <ArrowDownRight aria-hidden="true" />
                        </a>
                        <Link
                            href="/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ size: "sm", variant: "outline" })}
                        >
                            เปิดหน้าร้านจริง <ExternalLink aria-hidden="true" />
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    );
}
