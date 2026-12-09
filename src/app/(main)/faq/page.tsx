import type { Metadata } from "next";

import CustomerSecretary from "@/components/features/secretary/customer-helper";
import { PageTitle } from "@/components/ui/states";
import { getContent } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "คำถามที่พบบ่อย", alternates: { canonical: "/faq" } };

export default async function FaqPage() {
    await requireFeature("faq");
    const { faqs } = await getContent();
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
    };
    return (
        <div className="container-page max-w-3xl pb-10">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
            />
            <PageTitle title="คำถามที่พบบ่อย" />
            <CustomerSecretary page="/faq" />
            <div className="flex flex-col gap-2">
                {faqs.map((f) => (
                    <details
                        key={f.id}
                        className="group rounded-xl border border-border bg-card px-5 py-4 open:bg-muted/40"
                    >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                            {f.question}
                            <span
                                aria-hidden="true"
                                className="text-muted-foreground transition-transform group-open:rotate-45"
                            >
                                +
                            </span>
                        </summary>
                        <p className="whitespace-pre-line pt-3 text-[15px] text-muted-foreground">{f.answer}</p>
                    </details>
                ))}
            </div>
        </div>
    );
}
