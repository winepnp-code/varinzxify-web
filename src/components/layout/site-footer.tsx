import Link from "next/link";

import { AppIcon } from "@/components/ui/app-icon";
import { BRAND_COLORS } from "@/components/ui/brand-icons";
import { Tip } from "@/components/ui/overlay";
import { CONTACT_META, channelHref, contactChannels } from "@/lib/contact";
import { getSettings } from "@/lib/data";
import { helpLink, routeOff } from "@/lib/features";

const LINKS = [
    // คู่มือการใช้งาน (app/(main)/help ← src/content/guides/customer)
    { href: "/help", label: "คู่มือการใช้งาน" },
    { href: "/reviews", label: "รีวิวร้านค้า" },
    { href: "/contact", label: "ติดต่อร้าน" },
    { href: "/terms", label: "เงื่อนไขการใช้บริการ" },
    { href: "/privacy", label: "นโยบายความเป็นส่วนตัว" },
];

/** Section 15: Contact & Footer — ข้อมูลติดต่อแก้ได้จากหลังบ้าน (store_settings.contact) */
export async function SiteFooter() {
    const { store, contact, features, mail_codes } = await getSettings();
    const help = helpLink(features); // คำถามที่พบบ่อย + แจ้งเคลม
    // ลิงก์ "รับรหัสยืนยัน" (/code) แสดงเมื่อแอดมินเปิด /admin/settings/mail_codes
    return (
        <footer className="mt-16 border-t border-border bg-card pb-28 pt-12 lg:pb-12">
            <div className="container-page grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
                <div className="flex flex-col gap-3">
                    <p className="font-display text-xl font-semibold">{store.name}</p>
                    <p className="max-w-xs text-sm text-muted-foreground">{store.tagline}</p>
                    {contact.hours && <p className="text-sm text-muted-foreground">เวลาทำการ {contact.hours}</p>}
                </div>
                <nav aria-label="ลิงก์ช่วยเหลือ" className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm md:grid-cols-1">
                    {[...(mail_codes?.enabled ? [{ href: "/code", label: "รับรหัสยืนยันจากอีเมล" }] : []), ...(help ? [help] : []), ...LINKS]
                        .filter((l) => !routeOff(features, l.href))
                        .map((l) => (
                            <Link key={l.href} href={l.href} prefetch={false} className="text-muted-foreground hover:text-foreground">
                                {l.label}
                            </Link>
                        ))}
                </nav>
                <div className="flex flex-col gap-2 text-sm">
                    <p className="font-medium">ติดต่อเรา</p>
                    <ul className="flex flex-wrap gap-2">
                        {contactChannels(contact).map((c, i) => (
                            <li key={i}>
                                {/* ชี้ที่ไอคอน = ป้ายบอกชื่อช่องทาง (Tip จาก ui/overlay) */}
                                <Tip content={c.label}>
                                    <a
                                        href={channelHref(c)}
                                        target={c.type === "phone" || c.type === "email" ? undefined : "_blank"}
                                        rel="noopener noreferrer"
                                        aria-label={c.label}
                                        className="grid size-10 place-items-center rounded-full text-white transition hover:scale-110"
                                        style={{ background: BRAND_COLORS[c.type] }}
                                    >
                                        <AppIcon name={c.icon || CONTACT_META[c.type].icon} className="size-5" />
                                    </a>
                                </Tip>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <p className="container-page mt-10 text-xs text-muted-foreground">
                © {new Date().getFullYear()} {store.name}
            </p>
        </footer>
    );
}
