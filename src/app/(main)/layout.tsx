import type { ReactNode } from "react";

import FestiveEffects, { EffectsButton } from "@/components/effects/festive-effects";
import LiveTicker from "@/components/features/home/live-ticker";
import { imageUrl } from "@/components/features/products/product-card";
import AnnouncementPopup from "@/components/layout/announcement-popup";
import FloatingContact from "@/components/layout/floating-contact";
import FloatingDock from "@/components/layout/floating-dock";
import { MaintenanceScreen, OrdersPausedBar } from "@/components/layout/maintenance-screen";
import MobileBottomNav from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import MusicDock from "@/components/music/music-dock";
import BackButton from "@/components/ui/back-button";
import { accountApi, shopApi } from "@/lib/api/endpoints";
import { canAccessBackOffice, getActor } from "@/lib/auth";
import { hasCart } from "@/lib/cart-owner";
import { homeChannel } from "@/lib/channels";
import { contactChannels } from "@/lib/contact";
import { demoMode, getActivity, getContent, getSections, getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";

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

    const balance =
        demoMode || !actor || !isOn(settings.features, "wallet")
            ? null
            : await accountApi.wallet().then(
                  (w) => w.balance_satang,
                  () => null,
              );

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
            {on("header") && (
                <SiteHeader
                    cart={cartDrawer}
                    balance={balance}
                    bottomNav={on("mobile_nav")}
                    showBackOffice={isStaff}
                    isAuthenticated={Boolean(actor)}
                />
            )}
            {maintenance?.orders_paused && !maintenance.enabled && (
                <OrdersPausedBar message={maintenance.orders_message} />
            )}
            {on("live_ticker") && <LiveTicker initial={await getActivity(20)} />}
            <main id="main">
                <BackButton wrap="container-page pt-4" />
                {children}
            </main>
            {on("contact_footer") && <SiteFooter />}
            {on("mobile_nav") && <MobileBottomNav cart={cartDrawer} rewards={isOn(settings.features, "rewards")} />}
            {/* ปุ่มลอยทั้งหมดอยู่ใน FloatingDock (components/layout/floating-dock.tsx): เรียงแนวตั้งไม่ทับกัน
                แอดมินเลือกอุปกรณ์ที่แสดง + ให้ลูกค้ากดซ่อนได้ ที่ /admin/settings/ui */}
            <FloatingDock
                bottomNav={on("mobile_nav")}
                left={[
                    settings.effects?.allow_customer && (
                        <EffectsButton key="effects" config={settings.effects} homePath={homePath} />
                    ),
                    musicOn && !musicRight && <MusicDock key="music" config={settings.music!} homePath={homePath} />,
                ]}
                right={[
                    musicOn && musicRight && <MusicDock key="music" config={settings.music!} homePath={homePath} />,
                    settings.contact.floating !== false && (
                        <FloatingContact key="contact" channels={contactChannels(settings.contact)} />
                    ),
                ]}
            />
            <FestiveEffects config={settings.effects} homePath={homePath} />
            {content.announcements[0] && <AnnouncementPopup announcement={content.announcements[0]} />}
        </>
    );
}
