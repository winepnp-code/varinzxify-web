import { redirect } from "next/navigation";

import { RenderSection } from "@/components/features/home/registry";
import { homeChannel } from "@/lib/channels";
import { getSections, getSettings } from "@/lib/data";
import { hiddenHomeSections } from "@/lib/features";

export default async function HomePage() {
    const [sections, settings] = await Promise.all([getSections(), getSettings()]);
    // แอดมินเลือกโหมดหน้าแรกเป็นช่องทางอื่น (เช่น เติมเกม) → พาไปหน้านั้น · ตั้งค่าที่ /admin/settings/channels (lib/channels.ts)
    const home = homeChannel(settings);
    if (home) redirect(home.href);
    const off = hiddenHomeSections(settings.features);
    const ordered = [...sections].filter((s) => s.enabled && !off.includes(s.key)).sort((a, b) => a.sort - b.sort);

    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "OnlineStore",
        name: settings.store.name,
        description: settings.store.tagline,
        url: process.env.NEXT_PUBLIC_SITE_URL,
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
            />
            {ordered.map((s) => (
                <RenderSection key={s.key} k={s.key} />
            ))}
        </>
    );
}
