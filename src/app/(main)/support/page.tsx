import type { Metadata } from "next";
import { ArrowDown, BookOpen, ClipboardList, Headset, LogIn } from "lucide-react";
import Link from "next/link";

import TicketForm from "@/components/features/account/ticket-form";
import FaqList, { FaqJsonLd } from "@/components/features/help/faq-list";
import CustomerSecretary from "@/components/features/secretary/customer-helper";
import { buttonVariants } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/states";
import { accountApi } from "@/lib/api/endpoints";
import { hasAccessToken } from "@/lib/api/client";
import { getActor } from "@/lib/auth";
import { demoMode, getContent } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";
import { helpLink, isOn } from "@/lib/features";
import { cn } from "@/lib/utils";
import { warrantyUntil } from "@/lib/warranty";

export const metadata: Metadata = { title: "ช่วยเหลือ / แจ้งเคลม", alternates: { canonical: "/support" } };

const MORE_HELP = [
    { href: "/help", label: "คู่มือการใช้งาน", hint: "วิธีทำทีละขั้น", icon: BookOpen },
    { href: "/contact", label: "ติดต่อร้าน", hint: "ทักร้านโดยตรง", icon: Headset },
];

/** รายการที่เคลมได้ = ส่งมอบแล้ว + ยังอยู่ในประกัน (lib/warranty.ts สูตรเดียวกับ API) → ไม่ให้ลูกค้าเลือกของที่ API จะปฏิเสธ */
async function claimableItems() {
    if (demoMode) return [];
    const orders = await accountApi.orders({ pageSize: 20 });
    const now = Date.now();
    return orders.items
        .filter((o) => o.status === "delivered" || o.status === "processing")
        .flatMap((o) =>
            o.items.flatMap((i) => {
                const until = warrantyUntil(i.delivered_at, i.variant.warranty_days);
                if (!until || until.getTime() < now) return [];
                return [
                    {
                        id: i.id,
                        order_id: o.id,
                        label: `${o.order_no} · ${i.variant.product.name} ${i.variant.name} · เคลมได้ถึง ${until.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "Asia/Bangkok" })}`,
                    },
                ];
            }),
        );
}

/**
 * ช่วยเหลือ / แจ้งเคลม (/support) = คำถามที่พบบ่อย + ฟอร์มแจ้งปัญหา + ผู้ช่วย ในหน้าเดียว
 *   คอม: ผู้ช่วยเต็มความกว้างด้านบน ถัดลงมาคำถามอยู่ซ้าย ฟอร์มอยู่ขวา · มือถือ: เรียงลงมา มีปุ่มข้ามไปฟอร์มด้านบน
 *   ยังไม่ล็อกอิน → proxy.ts พาไปหน้าเข้าสู่ระบบก่อน · ลิงก์เก่า /faq พามาหน้านี้
 *   ร้านปิดระบบ FAQ (หลังบ้าน เปิด/ปิดระบบ) → เหลือเฉพาะฟอร์ม
 */
export default async function SupportPage() {
    const settings = await requireFeature("support");
    // รายการเคลมโหลดพร้อมการตรวจผู้ใช้ · เซสชันหมดอายุ (actor ว่าง) = ไม่ใช้ผลนี้
    const claims = (await hasAccessToken()) ? claimableItems() : null;
    claims?.catch(() => undefined);
    const [actor, { faqs }] = await Promise.all([getActor(), getContent()]);
    const faqOn = isOn(settings.features, "faq") && faqs.length > 0;
    const items = (actor && (await claims)) || [];

    // ทางลัดอื่น วางใต้คำถามและยืดเต็มที่เหลือ ให้ 2 คอลัมน์สูงเท่ากัน (ร้านปิด FAQ = ใต้ฟอร์ม)
    const moreHelp = (
        <nav aria-label="ช่องทางช่วยเหลืออื่น" className="mt-4 grid grid-cols-2 gap-3 lg:flex-1">
            {MORE_HELP.map(({ href, label, hint, icon: Icon }) => (
                <Link
                    key={href}
                    href={href}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors sm:p-4 hover:border-primary/60"
                >
                    <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0">
                        <span className="block text-sm font-medium">{label}</span>
                        <span className="block text-xs text-muted-foreground">{hint}</span>
                    </span>
                </Link>
            ))}
        </nav>
    );

    return (
        <div className={cn("container-page pb-10", faqOn ? "max-w-6xl" : "max-w-2xl")}>
            {faqOn && <FaqJsonLd faqs={faqs} />}
            <PageTitle
                title={helpLink(settings.features)!.label}
                subtitle={faqOn ? "หาคำตอบได้ทันที หรือส่งเรื่องให้ทีมงานช่วย" : "ทีมงานตอบกลับตามลำดับ"}
            />
            <a
                href="#support-form"
                className={cn(buttonVariants({ variant: "soft", size: "lg" }), "mb-6 w-full lg:hidden")}
            >
                แจ้งปัญหาหรือเคลมเลย
                <ArrowDown className="size-4" aria-hidden="true" />
            </a>
            <div className="mb-8">
                <CustomerSecretary page="/support" />
            </div>
            <div className={cn("grid gap-8", faqOn && "lg:grid-cols-2")}>
                {faqOn && (
                    <section aria-labelledby="faq-title" className="flex min-w-0 flex-col">
                        <h2 id="faq-title" className="mb-3 text-xl">
                            คำถามที่พบบ่อย
                        </h2>
                        <FaqList faqs={faqs} formHref="#support-form" />
                        {moreHelp}
                    </section>
                )}
                <section
                    id="support-form"
                    aria-labelledby="form-title"
                    className="min-w-0 scroll-mt-24"
                >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 id="form-title" className="text-xl">
                            แจ้งทีมงาน
                        </h2>
                        {actor && (
                            <Link
                                href="/account/claims"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
                            >
                                <ClipboardList className="size-4" aria-hidden="true" />
                                เรื่องที่แจ้งไว้
                            </Link>
                        )}
                    </div>
                    {actor ? (
                        <TicketForm items={items} />
                    ) : (
                        // data-guide เดียวกับฟอร์ม: คู่มือเคลม "พาไปดู" ยังชี้ถูกจุดเมื่อยังไม่ล็อกอิน
                        <div
                            data-guide="support.type"
                            className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-5"
                        >
                            <p className="text-muted-foreground">
                                เข้าสู่ระบบก่อนส่งเรื่อง เพื่อเลือกของที่ซื้อไว้มาเคลม และติดตามคำตอบจากทีมงาน
                            </p>
                            <Link
                                href="/login?next=%2Fsupport"
                                className={buttonVariants({ size: "lg", className: "w-full" })}
                            >
                                <LogIn className="size-4" aria-hidden="true" />
                                เข้าสู่ระบบเพื่อแจ้งเรื่อง
                            </Link>
                        </div>
                    )}
                    {!faqOn && moreHelp}
                </section>
            </div>
        </div>
    );
}
