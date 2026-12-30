import { ArrowDownRight, ExternalLink } from "lucide-react";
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
 * บน: ขั้นตอนแนะนำ · ล่าง: พรีวิวหน้าร้านจากค่าที่บันทึกแล้ว (เต็มกว้างทั้งคู่ จึงไม่มีช่องว่างเมื่อสูงไม่เท่ากัน) · เรื่องอื่นของหน้าร้านอยู่ในเมนูซ้าย หมวดหน้าร้าน */
const steps = [
    "ใส่ชื่อร้าน คำโปรย และโลโก้ให้คนจำร้านได้",
    "ทำแบนเนอร์หนึ่งเรื่องต่อหนึ่งปุ่ม เช่น «ดูโปรเดือนนี้» พาไปหน้า /promotions",
    "เช็กลิงก์ติดต่อและลองกดจากหน้าร้านก่อนแชร์",
];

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
            <div className="grid gap-4">
                <section className="@container rounded-2xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="font-medium">แนะนำให้เริ่มจากตรงนี้</h2>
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
                    </div>
                    <ol className="mt-3 grid gap-2 text-sm text-muted-foreground @3xl:grid-cols-3">
                        {steps.map((step, index) => (
                            <li key={step} className="flex gap-3 rounded-xl bg-muted/50 p-3">
                                <span
                                    className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                                    aria-hidden="true"
                                >
                                    {index + 1}
                                </span>
                                <span className="min-w-0">{step}</span>
                            </li>
                        ))}
                    </ol>
                </section>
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
                        <div className="@container space-y-2 p-3">
                            {settings.maintenance?.enabled ? (
                                <p className="rounded-lg bg-secondary p-3 text-sm">เปิดโหมดปิดปรับปรุงอยู่</p>
                            ) : redirect ? (
                                <p className="rounded-lg bg-secondary p-3 text-sm">หน้าแรกเปิดไปที่ {redirect.label}</p>
                            ) : (
                                <>
                                    {showsHero ? (
                                        <div className="grid items-center gap-4 rounded-lg bg-secondary p-3 @2xl:grid-cols-2 @2xl:p-4">
                                            <div className="min-w-0 space-y-2">
                                                <p className="break-words font-semibold @2xl:text-lg">
                                                    {hero?.title ?? settings.home_text.hero_title}
                                                </p>
                                                <p className="break-words text-xs text-secondary-foreground @2xl:text-sm">
                                                    {hero?.subtitle ?? settings.home_text.hero_subtitle}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                                    <span className="rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground">
                                                        เลือกซื้อเลย
                                                    </span>
                                                    <span className="break-all text-xs text-muted-foreground">
                                                        {hero ? (hero.link ?? "ไม่ได้ใส่ลิงก์") : "/products"}
                                                    </span>
                                                </div>
                                            </div>
                                            <BannerArtwork
                                                path={hero?.image_path}
                                                sizes="(min-width: 1024px) 520px, 90vw"
                                            />
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">ซ่อนแบนเนอร์หลักอยู่</p>
                                    )}
                                    {showsPromo && promo && (
                                        <div className="grid items-center gap-3 rounded-lg bg-accent p-3 @2xl:grid-cols-2 @2xl:gap-4 @2xl:px-4">
                                            <div className="min-w-0">
                                                <p className="break-words text-sm font-medium">{promo.title}</p>
                                                <p className="break-all text-xs text-muted-foreground">
                                                    {promo.link ?? "ไม่ได้ใส่ลิงก์"}
                                                </p>
                                            </div>
                                            <BannerArtwork
                                                path={promo.image_path}
                                                sizes="(min-width: 1024px) 520px, 90vw"
                                            />
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </AdminPreview>
            </div>
        </div>
    );
}
