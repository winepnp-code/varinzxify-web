import type { Metadata } from "next";
import Link from "next/link";

import { AppIcon } from "@/components/ui/app-icon";
import { BRAND_COLORS } from "@/components/ui/brand-icons";
import { buttonVariants } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/states";
import { CONTACT_META, channelHref, contactChannels } from "@/lib/contact";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "ติดต่อร้าน", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
    const { contact } = await getSettings();
    const channels = contactChannels(contact);
    return (
        <div className="container-page max-w-2xl pb-10">
            <PageTitle title="ติดต่อร้าน" subtitle={contact.hours ? `เวลาทำการ ${contact.hours}` : undefined} />
            <ul className="grid gap-3 sm:grid-cols-2">
                {channels.map((c, i) => (
                    <li key={i}>
                        <a
                            href={channelHref(c)}
                            target={c.type === "phone" || c.type === "email" ? undefined : "_blank"}
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
                        >
                            <span
                                className="grid size-12 shrink-0 place-items-center rounded-full text-white"
                                style={{ background: BRAND_COLORS[c.type] }}
                            >
                                <AppIcon name={c.icon || CONTACT_META[c.type].icon} className="size-6" />
                            </span>
                            <span className="min-w-0">
                                <span className="block font-medium">{c.label}</span>
                                <span className="block truncate text-sm text-muted-foreground">{c.value}</span>
                            </span>
                        </a>
                    </li>
                ))}
            </ul>
            {channels.length === 0 && <p className="text-sm text-muted-foreground">ร้านยังไม่ได้ตั้งช่องทางติดต่อ</p>}
            <Link href="/support#support-form" className={buttonVariants({ variant: "soft", size: "lg", className: "mt-4 w-full" })}>
                แจ้งปัญหา / แจ้งเคลม
            </Link>
        </div>
    );
}
