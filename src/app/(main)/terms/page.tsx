import type { Metadata } from "next";

import { PageTitle } from "@/components/ui/states";
import { getSettings } from "@/lib/data";
import { resolveLegalContent } from "@/lib/legal-content";

export const metadata: Metadata = { title: "เงื่อนไขการใช้บริการ", alternates: { canonical: "/terms" } };

/** เนื้อหาแก้ไขจากหลังบ้าน (store_settings.legal.terms_md) — แสดงเป็นข้อความล้วน ไม่ render HTML (กัน XSS) */
export default async function Page() {
    const { legal, store, rental } = await getSettings();
    return (
        <div className="container-page max-w-3xl pb-10">
            <PageTitle title="เงื่อนไขการใช้บริการ" />
            <article className="whitespace-pre-line rounded-xl border border-border bg-card p-6 leading-relaxed text-[15px]">
                {resolveLegalContent("terms_md", legal.terms_md, { rental, name: store.name })}
            </article>
        </div>
    );
}
