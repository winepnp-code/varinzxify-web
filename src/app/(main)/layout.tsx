import Script from "next/script";
import type { ReactNode } from "react";

import { DEFAULT_EFFECTS, EFFECT_LIST } from "@/components/effects/effects-data";
import FestiveEffects from "@/components/effects/festive-effects";
import LiveTicker from "@/components/features/home/live-ticker";
import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import { imageUrl } from "@/components/features/products/product-card";
import AnnouncementPopup from "@/components/layout/announcement-popup";
import FloatingDock from "@/components/layout/floating-dock";
import { MaintenanceScreen, OrdersPausedBar } from "@/components/layout/maintenance-screen";
import MobileBottomNav from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { StoreSearch } from "@/components/layout/store-search";
import MusicDock from "@/components/music/music-dock";
import BackButton from "@/components/ui/back-button";
import { getAccountProfile } from "@/lib/account-profile";
import { accountApi, shopApi } from "@/lib/api/endpoints";
import { canAccessBackOffice, getActor } from "@/lib/auth";
import { hasCart } from "@/lib/cart-owner";
import { homeChannel, storeShortcuts } from "@/lib/channels";
import { channelHref, contactChannels } from "@/lib/contact";
import { demoMode, getActivity, getContent, getSections, getSettings } from "@/lib/data";
import { hiddenAccountSections, isOn } from "@/lib/features";
import { parseHomeDesign, resolveHomeDesign, signupImageUrl } from "@/lib/home-design";
import { normalizeTheme } from "@/lib/theme";
import { avatarUrl } from "@/lib/storage-url";

/** Header / Contact & Footer / Mobile Nav เปิด-ปิดได้จากหลังบ้าน (site_sections) */
export default async function ShopLayout({ children }: { children: ReactNode }) {
    const [sections, cart, actor, settings, content] = await Promise.all([
        getSections(),
        hasCart(),
        getActor(),
        getSettings(),
        getContent(),
    ]);
    const on = (key: string) => sections.find((s) => s.key === key)?.enabled !== false;
    const currentCart = demoMode || !cart ? null : await shopApi.cart().catch(() => null);
    const cartDrawer = {
        count: currentCart?.count ?? 0,
        subtotal: currentCart?.subtotal_satang ?? 0,
        lines: (currentCart?.lines ?? []).map(({ id, quantity, player_uid, player_server, variant }) => {
            const product = variant.product;
            const cover = product.images?.toSorted((a, b) => a.sort - b.sort)[0];
            return {
                id,
                quantity,
                player_uid,
                player_server,
                quantityLimit: variant.delivery_mode === "provider" ? 1 : 10,
                name: product.name,
                slug: product.slug,
                variant: variant.name,
                unit_price_satang: variant.sale_price_satang,
                unavailable: !variant.active || product.status !== "active",
                image: cover ? imageUrl(cover.storage_path) : undefined,
            };
        }),
    };

    const [balance, profile] = await Promise.all([
        demoMode || !actor || !isOn(settings.features, "wallet")
            ? null
            : accountApi.wallet().then(
                  (w) => w.balance_satang,
                  () => null,
              ),
        actor ? getAccountProfile().catch(() => null) : null,
    ]);
    const account: AccountMenuData | null = actor
        ? {
              name: profile?.display_name || profile?.username || "บัญชีของฉัน",
              avatar: avatarUrl(profile?.avatar_path),
              hidden: hiddenAccountSections(settings.features),
              balance,
              showBackOffice: canAccessBackOffice(actor),
          }
        : null;
    const shortcuts = storeShortcuts(settings);
    const bottomNav = on("mobile_nav");
    // หน้าแรกแบบ market → แถบล่าง 4 ปุ่ม (mobile-bottom-nav.tsx) ใช้สีจากค่าเทมเพลต
    const homeDesign = parseHomeDesign(settings.home_design);
    const marketDesign = homeDesign.template === "market"
        ? resolveHomeDesign(homeDesign, normalizeTheme(settings.theme))
        : null;

    // กล่องเพลงประจำร้าน (ตั้งที่ /admin/settings/music) → components/music/music-dock.tsx (ปุ่มขึ้นหลังหน้าโหลดเสร็จ · แหล่ง file/melody = ปุ่มเครื่องดนตรี)
    const music = settings.music;
    const musicOn = Boolean(
        music?.enabled &&
        (music.source === "melody"
            ? true
            : music.source === "file"
              ? Boolean(music.audio_url)
              : (music.playlist?.length ?? 0) + (music.festive?.length ?? 0) > 0),
    );
    const musicRight = music?.position === "bottom-right";
    const homePath = homeChannel(settings)?.href ?? "/";

    // ค่าที่ส่งให้ผู้ช่วยหน้าเว็บ (public/assistant/widget.js อ่านจาก #vixie-config)
    // ช่องทางติดต่อ + ปุ่มเลือกเอฟเฟกต์ ย้ายไปอยู่ในผู้ช่วยแล้ว (แทนปุ่มลอยเดิม) · กล่องเพลงยังลอยแยกเหมือนเดิม
    const fx = settings.effects ?? DEFAULT_EFFECTS;
    const fxAny = fx.enabled || fx.floating?.enabled || fx.click?.enabled || fx.trail?.enabled;
    const assistantConfig = {
        contact: contactChannels(settings.contact).map((c) => ({
            label: c.label,
            href: channelHref(c),
            external: c.type !== "phone" && c.type !== "email",
        })),
        effects:
            fxAny && fx.allow_customer
                ? { list: EFFECT_LIST, homeOnly: fx.scope === "home" ? homePath : null }
                : null,
    };

    const maintenance = settings.maintenance;
    const isStaff = canAccessBackOffice(actor);
    if (maintenance?.enabled && !isStaff)
        return (
            <MaintenanceScreen
                storeName={settings.store.name}
                message={maintenance.message}
                channels={contactChannels(settings.contact)}
            />
        );

    return (
        <>
            {maintenance?.enabled && (
                <p className="bg-destructive px-4 py-1.5 text-center text-xs font-medium text-white">
                    โหมดปิดปรับปรุงเปิดอยู่ — ลูกค้าเห็นหน้าปิดปรับปรุง (คุณเห็นเว็บปกติเพราะเป็นทีมงาน)
                </p>
            )}
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2"
            >
                ข้ามไปยังเนื้อหาหลัก
            </a>
            {on("header") ? (
                <SiteHeader
                    cart={cartDrawer}
                    account={account}
                    bottomNav={bottomNav}
                    // ร้านแน่น → หัวเว็บ 3 ชั้น + ลิ้นชักมือถือแบบมีการ์ดสมาชิก (site-header.tsx)
                    pastel={Boolean(marketDesign)}
                    mascot={marketDesign ? signupImageUrl(marketDesign.signup_image_path) : null}
                />
            ) : (
                <div className="container-page flex items-center justify-end gap-1">
                    <StoreSearch shortcuts={shortcuts} />
                    <div className={bottomNav ? "hidden lg:block" : undefined}>
                        <AccountMenu account={account} variant="label" />
                    </div>
                </div>
            )}
            {maintenance?.orders_paused && !maintenance.enabled && (
                <OrdersPausedBar message={maintenance.orders_message} />
            )}
            {on("live_ticker") && <LiveTicker initial={await getActivity(20)} pastel={Boolean(marketDesign)} />}
            <main
                id="main"
                className={
                    bottomNav && !on("contact_footer")
                        ? "pb-[calc(max(.75rem,env(safe-area-inset-bottom))+4rem)] lg:pb-0"
                        : undefined
                }
            >
                <BackButton wrap="container-page pt-4" />
                {children}
            </main>
            {on("contact_footer") && <SiteFooter />}
            {bottomNav && (
                <MobileBottomNav
                    cart={cartDrawer}
                    account={account}
                    shortcuts={shortcuts}
                    rewards={isOn(settings.features, "rewards")}
                    // หน้าแรกแบบ market (ร้านแน่น) → แถบล่าง 4 ปุ่ม: เมนูผู้ใช้งาน/แจกโค้ด/แจ้งเตือน/ตะกร้า
                    variant={marketDesign ? "market" : "default"}
                    // ชมพูของแถบล่าง = สีรองของร้านแน่น (ค่าเริ่มต้น #ff5178 ตามรูปอ้างอิง ตั้งได้ที่หลังบ้าน)
                    pink={marketDesign?.accent}
                    coupons={isOn(settings.features, "coupons")}
                />
            )}
            {/* ปุ่มลอยทั้งหมดอยู่ใน FloatingDock (components/layout/floating-dock.tsx): เรียงแนวตั้งไม่ทับกัน
                แอดมินเลือกอุปกรณ์ที่แสดง + ให้ลูกค้ากดซ่อนได้ ที่ /admin/settings/ui */}
            <FloatingDock
                bottomNav={bottomNav}
                left={[
                    musicOn && !musicRight && <MusicDock key="music" config={settings.music!} homePath={homePath} />,
                ]}
                right={[
                    musicOn && musicRight && <MusicDock key="music" config={settings.music!} homePath={homePath} />,
                ]}
            />
            <FestiveEffects config={settings.effects} homePath={homePath} />
            {content.announcements[0] && <AnnouncementPopup announcement={content.announcements[0]} />}
            {/* ผู้ช่วยหน้าเว็บ "Vixie Crew": สคริปต์ไฟล์เดียว public/assistant/widget.js (ซอร์ส: assistant-widget/)
                แสดงใน Shadow DOM ไม่ชน CSS ของเว็บ · คุยผ่าน Supabase Edge Function assistant-chat (อ่านอย่างเดียว แก้เว็บไม่ได้)
                โหลดหลังหน้าเว็บเสร็จ (lazyOnload) ไม่ถ่วงความเร็วหน้าแรก */}
            <script
                type="application/json"
                id="vixie-config"
                // JSON ล้วน (ไม่รันเป็นโค้ด) · แทน "<" กันปิดแท็ก script
                dangerouslySetInnerHTML={{ __html: JSON.stringify(assistantConfig).replace(/</g, "\\u003c") }}
            />
            <Script src="/assistant/widget.js" strategy="lazyOnload" />
        </>
    );
}
