import "@/styles/globals.css";

import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { getSettings } from "@/lib/data";
import { publicEnv } from "@/lib/env";
import { publicImageUrl } from "@/lib/storage-url";
import { darkClass, isGlassTheme, surfaceTheme, themeCss } from "@/lib/theme";
import { normalizeUi } from "@/lib/ui-settings";

import { Providers } from "./providers";
import InviteRedirect from "./auth/accept-invite/invite-redirect";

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
    const theme = surfaceTheme((await getSettings()).theme, "store");
    return { themeColor: theme.background, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

/** ธีมสีจากหลังบ้าน: ฝังตัวแปร CSS ตั้งแต่ HTML แรก (ไม่มีจอกระพริบสีเดิม) */
export default async function RootLayout({ children }: { children: ReactNode }) {
    const settings = await getSettings();
    const theme = settings.theme;
    // ค่าหน้าตา & การเคลื่อนไหวจากหลังบ้าน (/admin/settings/ui) → ส่งให้ Providers → UiProvider
    const ui = normalizeUi(settings.ui);
    return (
        <html
            lang="th"
            className={darkClass(theme)}
            // data-motion: CSS ใช้ปรับความเร็ว/ปิดแอนิเมชัน (loaders.css, overlay)
            data-motion={ui.motion}
            // data-surface: ธีมจิ้งจอกกลาส = การ์ดกระจกใสบนพื้นไล่สี (styles/glass.css)
            data-surface={isGlassTheme(theme) ? "glass" : undefined}
            // data-white-store: เจ้าของเลือกพื้นหน้าร้านขาวล้วน → ไม่ไล่สี (styles/glass.css)
            data-white-store={theme.white_store || undefined}
            data-button-effect={ui.button_effect}
            data-check-effect={ui.check_effect}
            // data-blur: ปิดเบลอกระจกของ overlay ได้จากหลังบ้าน (overlay.css)
            data-blur={ui.overlay_blur ? "on" : "off"}
        >
            <head>
                {/* เนื้อหาที่ส่งตามมาทีหลัง (Suspense/loading.tsx) ให้ขึ้นจอทันทีที่มาถึง
                    เดิม React หน่วงไว้ 0.3 วินาทีต่อชั้นนับจากเวลาใน $RT ทั้งที่ข้อมูลอยู่ในเครื่องลูกค้าแล้ว
                    ต้องอยู่ก่อนสไตล์และเนื้อหา · ถ้า React เปลี่ยนชื่อตัวแปรนี้ในอนาคต = กลับไปหน่วงแบบเดิม หน้าไม่พัง */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: 'Object.defineProperty(window,"$RT",{get:function(){return -1e3},set:function(){}})',
                    }}
                />
                {/* ค่าสีและฟอนต์ผ่าน normalizeTheme ก่อนฝังใน HTML (lib/theme.ts) */}
                <style id="theme-vars" dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
            </head>
            <body className="min-h-dvh">
                <InviteRedirect />
                <Providers ui={ui}>{children}</Providers>
            </body>
        </html>
    );
}
