import type { Metadata } from "next";
import { redirect } from "next/navigation";

import FaqList, { FaqJsonLd } from "@/components/features/help/faq-list";
import CustomerSecretary from "@/components/features/secretary/customer-helper";
import { PageTitle } from "@/components/ui/states";
import { getContent } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";
import { isOn } from "@/lib/features";

export const metadata: Metadata = { title: "คำถามที่พบบ่อย", alternates: { canonical: "/faq" } };

/**
 * คำถามที่พบบ่อยรวมอยู่หน้าเดียวกับแจ้งปัญหา (/support) แล้ว → ลิงก์เก่าพาไปที่นั่น
 * หน้านี้ใช้จริงเฉพาะร้านที่ปิดระบบแจ้งปัญหา (lib/features.ts "support")
 */
export default async function FaqPage() {
    const settings = await requireFeature("faq");
    if (isOn(settings.features, "support")) redirect("/support");
    const { faqs } = await getContent();
    return (
        <div className="container-page max-w-3xl pb-10">
            <FaqJsonLd faqs={faqs} />
            <PageTitle title="คำถามที่พบบ่อย" />
            <CustomerSecretary page="/faq" />
            <FaqList faqs={faqs} />
        </div>
    );
}
