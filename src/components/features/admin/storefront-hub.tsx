import {
    ArrowDownRight,
    ArrowRight,
    ExternalLink,
    LayoutTemplate,
    Palette,
    PanelsTopLeft,
    Settings2,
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
import { settingPermission, type Permission } from "@/lib/validators/access";

/* ศูนย์จัดการหน้าร้าน ที่ /admin/settings/store (app/admin/settings/[key]/page.tsx)
 * ซ้าย: พรีวิวหน้าร้านจากค่าที่บันทึกแล้ว · ขวา: ขั้นตอนแนะนำ · ล่าง: ลิงก์ไปหน้าตั้งค่าแต่ละเรื่อง (กรองตามสิทธิ์) */
type Item = { href: string; label: string; hint: string; permission: Permission };

function setting(key: string, label: string, hint: string): Item {
    return { href: `/admin/settings/${key}`, label, hint, permission: settingPermission(key) };
}

const groups = [
    {
        title: "หน้าแรกและแบนเนอร์",
        icon: LayoutTemplate,
        items: [
            setting("home_design", "รูปแบบหน้าแรก", "เลือกเทมเพลต ปรับแต่ง และดูตัวอย่างบนมือถือกับเดสก์ท็อป"),
            {
                href: "/admin/r/banners",
                label: "แบนเนอร์และลิงก์ปุ่ม",
                hint: "ตั้งหัวข้อ รูป และปลายทาง เช่น /promotions",
                permission: "content.manage",
            },
            setting("home_text", "แบบแบนเนอร์หลัก", "เลือกแบบสไลด์เห็นภาพข้างๆ / เต็มกว้าง / คลาสสิก"),
            {
                href: "/admin/sections",
                label: "จัดส่วนต่าง ๆ บนหน้าแรก",
                hint: "เปิด ซ่อน และเรียงลำดับส่วนต่าง ๆ",
                permission: "content.manage",
            },
            {
                href: "/admin/r/announcements",
                label: "ประกาศร้าน",
                hint: "แจ้งข่าวพร้อมลิงก์และช่วงเวลาแสดง",
                permission: "content.manage",
            },
        ],
    },
    {
        title: "ลิงก์และข้อมูลลูกค้า",
        icon: PanelsTopLeft,
        items: [
            setting("contact", "ช่องทางติดต่อและโซเชียล", "จัดการ LINE โซเชียล และปุ่มติดต่อลอย"),
            setting("channels", "เมนูช่องทางขายและหน้าแรก", "เลือกหน้าแรกและช่องทางที่ลูกค้าเห็น"),
            {
                href: "/admin/r/faqs",
                label: "คำถามที่พบบ่อย",
                hint: "เขียนคำถามและคำตอบที่ลูกค้าค้นได้",
                permission: "content.manage",
            },
            setting("legal", "ข้อกำหนดและความเป็นส่วนตัว", "แก้ข้อความเงื่อนไขการใช้บริการและนโยบาย"),
        ],
    },
    {
        title: "หน้าตาและบรรยากาศ",
        icon: Palette,
        items: [
            setting("theme", "สี ฟอนต์ และธีม", "เลือกฟอนต์หัวข้อ ฟอนต์ข้อความ และชุดสี"),
            setting("ui", "หน้าตาและการเคลื่อนไหว", "ปรับตัวโหลด การแจ้งเตือน และเมนู"),
            setting("effects", "ตกแต่งร้าน (เอฟเฟกต์)", "เลือกชุดตกแต่ง ลายพื้นหลัง และช่วงเทศกาล"),
            setting("music", "เพลงและเครื่องดนตรี", "เลือกเพลง รูปปุ่ม และลองเล่นในพรีวิว"),
        ],
    },
    {
        title: "การแสดงผลและสถานะร้าน",
        icon: Settings2,
        items: [
            setting("product_display", "การแสดงสินค้า", "ปรับการเรียงและจำนวนสินค้าต่อหน้า"),
            setting("features", "เปิดหรือซ่อนฟีเจอร์", "เลือกส่วนที่ลูกค้าใช้งานได้"),
            setting("maintenance", "ปิดปรับปรุงร้าน", "ตั้งข้อความแจ้งลูกค้าหรือพักรับคำสั่งซื้อ"),
            setting("payment_info", "ข้อมูลชำระเงิน", "จัดการช่องทางและข้อความที่ลูกค้าเห็นตอนจ่าย"),
        ],
    },
] satisfies { title: string; icon: typeof LayoutTemplate; items: Item[] }[];

export default async function StorefrontHub({ permissions }: { permissions: ReadonlySet<Permission> }) {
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
            <div className="grid gap-4 xl:grid-cols-2">
                {groups.map(({ title, icon: Icon, items }) => {
                    const visible = items.filter((item) => permissions.has(item.permission));
                    if (visible.length === 0) return null;
                    return (
                        <section key={title} className="min-w-0 rounded-2xl border border-border bg-card p-4">
                            <h2 className="mb-2 flex items-center gap-2 font-medium">
                                <Icon className="size-4 text-primary" aria-hidden="true" /> {title}
                            </h2>
                            <ul className="divide-y divide-border">
                                {visible.map(({ href, label, hint }) => (
                                    <li key={href}>
                                        <Link
                                            href={href}
                                            className="group flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-muted"
                                        >
                                            <div>
                                                <p className="text-sm font-medium group-hover:text-primary">{label}</p>
                                                <p className="text-xs text-muted-foreground">{hint}</p>
                                            </div>
                                            <ArrowRight
                                                className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                                                aria-hidden="true"
                                            />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
