import type { Metadata } from "next";

import HomeContent from "@/components/features/home/home-content";
import { AccountMenu } from "@/components/features/account/account-menu";
import LiveTicker from "@/components/features/home/live-ticker";
import MobileBottomNav from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { StoreSearch } from "@/components/layout/store-search";
import { requireStaff } from "@/lib/auth";
import { storeShortcuts } from "@/lib/channels";
import { getActivity, getSections, getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";
import { parseHomeDesign, resolveHomeDesign, signupImageUrl } from "@/lib/home-design";
import { applySections } from "@/lib/section-preview";
import { surfaceTheme } from "@/lib/theme";
import { settingPermission } from "@/lib/validators/access";
import type { HomeDesign } from "@/lib/validators/home-design";

import PreviewSurface from "./preview-surface";

export const metadata: Metadata = { title: "ตัวอย่างหน้าแรก", robots: { index: false, follow: false } };

const emptyCart = { count: 0, subtotal: 0, lines: [] };

/**
 * หน้าแรกจำลองสำหรับแอดมิน (เปิดใน iframe) ใช้ component และข้อมูลจริงชุดเดียวกับ app/(main)/layout.tsx + page.tsx
 *   ?design=   เทมเพลตที่กำลังเลือก ← home-template-gallery.tsx
 *   ?sections= ลำดับ/เปิดปิดที่กำลังจัด ← home-live-preview.tsx
 */
export default async function HomeDesignPreview({
    searchParams,
}: {
    searchParams: Promise<{ design?: string | string[]; sections?: string | string[] }>;
}) {
    await requireStaff(settingPermission("home_design"));
    const [{ design, sections: draft }, settings, saved] = await Promise.all([searchParams, getSettings(), getSections()]);
    let previewDesign: HomeDesign | undefined;
    if (typeof design === "string" && design.length <= 600) {
        try {
            previewDesign = parseHomeDesign(JSON.parse(design));
        } catch {
            previewDesign = undefined;
        }
    }
    const sections = applySections(saved, draft);
    const enabled = (key: string) => sections.find((section) => section.key === key)?.enabled !== false;
    // เทมเพลตร้านแน่น (market) ใช้หัวเว็บและแถบล่างของตัวเอง เหมือน app/(main)/layout.tsx
    const homeDesign = previewDesign ?? parseHomeDesign(settings.home_design);
    const market = homeDesign.template === "market" ? resolveHomeDesign(homeDesign, surfaceTheme(settings.theme, "store")) : null;
    const bottomNav = enabled("mobile_nav");
    const shortcuts = storeShortcuts(settings);

    return (
        <PreviewSurface>
            {enabled("header") ? (
                <SiteHeader
                    preview
                    cart={emptyCart}
                    bottomNav={bottomNav}
                    pastel={Boolean(market)}
                    stacked={market?.header === "stack"}
                    mascot={market ? signupImageUrl(market.signup_image_path) : null}
                    topbar={market?.topbar}
                    topbarRight={market?.topbar_right}
                />
            ) : (
                // ปิดส่วนหัวแล้ว หน้าร้านยังมีปุ่มค้นหา + บัญชี
                <div inert className="container-page flex items-center justify-end gap-1">
                    <StoreSearch shortcuts={shortcuts} />
                    <div className={bottomNav ? "hidden lg:block" : undefined}>
                        <AccountMenu account={null} variant="label" />
                    </div>
                </div>
            )}
            {enabled("live_ticker") && <LiveTicker initial={await getActivity(20)} pastel={market?.header === "stack"} />}
            <main id="main" className={bottomNav && !enabled("contact_footer") ? "pb-28 lg:pb-0" : undefined}>
                <HomeContent settings={settings} sections={sections} design={previewDesign} />
            </main>
            {enabled("contact_footer") && <SiteFooter />}
            {bottomNav && (
                <div inert>
                    <MobileBottomNav
                        preview
                        cart={emptyCart}
                        account={null}
                        shortcuts={shortcuts}
                        rewards={isOn(settings.features, "rewards")}
                        variant={market ? "market" : "default"}
                    />
                </div>
            )}
        </PreviewSurface>
    );
}
