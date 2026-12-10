import "@/styles/globals.css";

import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai, Kanit, Prompt } from "next/font/google";
import type { ReactNode } from "react";

import { getSettings } from "@/lib/data";
import { publicEnv } from "@/lib/env";
import { publicImageUrl } from "@/lib/storage-url";
import { normalizeTheme, themeCss } from "@/lib/theme";
import { normalizeUi } from "@/lib/ui-settings";

import { Providers } from "./providers";

// ใช้เฉพาะ Prompt + Kanit ทั้งหน้าร้านและหลังบ้าน (ตัวบาง–ตัวหนา) — next/font โฮสต์เองและ preload ให้
const prompt = Prompt({
    subsets: ["thai", "latin"],
    weight: ["300", "400", "500", "600", "700"],
    variable: "--font-prompt",
    display: "swap",
});
// ฟอนต์หน้าตัวเลข/ข้อมูลของหลังบ้าน (Dashboard + รายงาน ผ่านคลาส .vz-font ใน dashboard.css)
// แคบและอ่านตัวเลขง่ายกว่า Prompt → ข้อความไม่ล้นในการ์ดเล็ก · preload: false = โหลดเฉพาะหน้าที่ใช้จริง (หน้าร้านไม่โหลด)
const plex = IBM_Plex_Sans_Thai({
    subsets: ["thai", "latin"],
    weight: ["300", "400", "500", "600", "700"],
    variable: "--font-plex",
    display: "swap",
    preload: false,
});
const kanit = Kanit({
    subsets: ["thai", "latin"],
    weight: ["300", "400", "500", "600", "700"],
    variable: "--font-kanit",
    display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
    const s = await getSettings();
    const title = `${s.store.name} — ${s.store.tagline}`;
    const favicon = publicImageUrl(s.store.favicon_path);
    return {
        metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
        title: { default: title, template: `%s · ${s.store.name}` },
        description: s.home_text.hero_subtitle,
        applicationName: s.store.name,
        ...(favicon ? { icons: { icon: favicon, apple: favicon } } : {}),
        alternates: { canonical: "/" },
        openGraph: {
            type: "website",
            locale: "th_TH",
            siteName: s.store.name,
            title,
            description: s.home_text.hero_subtitle,
            images: ["/og.png"],
        },
        twitter: { card: "summary_large_image" },
        appleWebApp: { capable: true, title: s.store.name, statusBarStyle: "default" },
    };
}

export async function generateViewport(): Promise<Viewport> {
    const theme = normalizeTheme((await getSettings()).theme);
    return { themeColor: theme.background, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

/** ธีมสีจากหลังบ้าน: ฝังตัวแปร CSS ตั้งแต่ HTML แรก (ไม่มีจอกระพริบสีเดิม) */
export default async function RootLayout({ children }: { children: ReactNode }) {
    const settings = await getSettings();
    const theme = settings.theme;
    const dark = normalizeTheme(theme).mode === "dark";
    // ค่าหน้าตา & การเคลื่อนไหวจากหลังบ้าน (/admin/settings/ui) → ส่งให้ Providers → UiProvider
    const ui = normalizeUi(settings.ui);
    return (
        <html
            lang="th"
            className={`${prompt.variable} ${kanit.variable} ${plex.variable}${dark ? " dark" : ""}`}
            // data-motion: CSS ใช้ปรับความเร็ว/ปิดแอนิเมชัน (loaders.css, overlay)
            data-motion={ui.motion}
            data-button-effect={ui.button_effect}
            data-check-effect={ui.check_effect}
            // data-blur: ปิดเบลอกระจกของ overlay ได้จากหลังบ้าน (overlay.css)
            data-blur={ui.overlay_blur ? "on" : "off"}
        >
            <head>
                {/* ค่าสีผ่านการตรวจรูปแบบ #RRGGBB แล้ว (lib/theme.ts) */}
                <style id="theme-vars" dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
            </head>
            <body className="min-h-dvh">
                <Providers ui={ui}>{children}</Providers>
            </body>
        </html>
    );
}
