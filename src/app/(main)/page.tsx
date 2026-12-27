import { redirect } from "next/navigation";

import HomeContent from "@/components/features/home/home-content";
import { RobuxSpotlight } from "@/components/features/game-topup/robux-spotlight";
import { homeChannel, robuxLink } from "@/lib/channels";
import { getSections, getSettings } from "@/lib/data";

export default async function HomePage() {
    const [sections, settings] = await Promise.all([getSections(), getSettings()]);
    // แอดมินเลือกโหมดหน้าแรกเป็นช่องทางอื่น (เช่น เติมเกม) → พาไปหน้านั้น · ตั้งค่าที่ /admin/settings/channels (lib/channels.ts)
    const home = homeChannel(settings);
    if (home) redirect(home.href);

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
            {/* Robux เด่นบนสุดของหน้าแรกทุกเทมเพลต (เฉพาะตอนเปิดขาย /admin/robux) */}
            {robuxLink(settings) && <RobuxSpotlight className="container-page py-4" />}
            <HomeContent settings={settings} sections={sections} />
        </>
    );
}
