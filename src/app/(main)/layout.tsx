import Script from "next/script";
import { cache, Suspense, type ReactNode } from "react";

import { DEFAULT_EFFECTS, EFFECT_LIST, hasAnyEffect } from "@/components/effects/effects-data";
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
import { getAccountProfile, getBalance } from "@/lib/account-profile";
import { hasAccessToken } from "@/lib/api/client";
import { canAccessBackOffice, getActor } from "@/lib/auth";
import { getCart, hasOwner } from "@/lib/cart";
import { homeChannel, storeShortcuts } from "@/lib/channels";
import { channelHref, contactChannels } from "@/lib/contact";
import { demoMode, getActivity, getContent, getSections, getSettings } from "@/lib/data";
import { hiddenAccountSections, isOn } from "@/lib/features";
import { parseHomeDesign, resolveHomeDesign, signupImageUrl } from "@/lib/home-design";
import { surfaceTheme } from "@/lib/theme";
import { avatarUrl } from "@/lib/storage-url";
import { normalizeUi } from "@/lib/ui-settings";

// แถบกิจกรรมและประกาศไม่ต้องขวางการแสดงเมนูและเนื้อหาหลัก
// pastel = ร้านแน่นแบบหัวเว็บ 3 ชั้น → แถบ LIVE สีพาสเทล · แถวเดียวใช้แถบ LIVE แบบหลัก (live-ticker.tsx)
async function StoreActivity({ pastel }: { pastel: boolean }) {
    return <LiveTicker initial={await getActivity(20)} pastel={pastel} />;
}

async function StoreAnnouncement({ content }: { content: Promise<Awaited<ReturnType<typeof getContent>> | null> }) {
    const list = (await content)?.announcements ?? [];
    // ประกาศที่มีรูปขึ้นป๊อปอัปก่อน
    const announcement = list.find((a) => a.image_path) ?? list[0];
    return announcement ? <AnnouncementPopup announcement={announcement} /> : null;
}

/**
 * ข้อมูลของคนที่เปิดหน้า (บัญชี ตะกร้า ยอดเงิน) → หัวเว็บ เมนูล่าง และผู้ช่วย
 * ทุกคำขอเริ่มพร้อมกัน และไม่ขวางเนื้อหาหน้า: ระหว่างรอแสดงหัวเว็บแบบยังไม่มีตัวเลข (MemberSlot ด้านล่าง)
 */
const loadMember = cache(async () => {
    const settings = await getSettings();
    const [actor, currentCart, balance, profile] = await Promise.all([
        getActor(),
        demoMode ? null : getCart().catch(() => null),
        isOn(settings.features, "wallet") ? getBalance() : null,
        hasAccessToken().then((signedIn) => (signedIn ? getAccountProfile() : null)).catch(() => null),
    ]);
    const cartDrawer = {
        count: currentCart?.count ?? 0,
        subtotal: currentCart?.subtotal_satang ?? 0,
        lines: (currentCart?.lines ?? []).map(({ id, quantity, player_uid, player_server, variant, font_upgrade_from, upgrade_license_no, stock_left }) => {
            const product = variant.product;
            const cover = product.images?.toSorted((a, b) => a.sort - b.sort)[0];
            return {
                id,
                quantity,
                player_uid,
                player_server,
                upgrade_from: upgrade_license_no,
                quantityLimit: variant.delivery_mode === "provider" || font_upgrade_from ? 1 : 10,
                name: product.name,
                slug: product.slug,
                variant: variant.name,
                unit_price_satang: variant.sale_price_satang,
                unavailable: !variant.active || product.status !== "active",
                stock_left,
                image: cover ? imageUrl(cover.storage_path) : undefined,
            };
        }),
    };

    const account: AccountMenuData | null = actor
        ? {
              name: profile?.display_name || profile?.username || "บัญชีของฉัน",
              avatar: avatarUrl(profile?.avatar_path),
              hidden: hiddenAccountSections(settings.features, actor),
              balance,
              showBackOffice: canAccessBackOffice(actor),
          }
        : null;
    return { cart: cartDrawer, account, username: profile?.username || profile?.display_name || "", code: profile?.customer_code ?? "" };
});
type Member = Pick<Awaited<ReturnType<typeof loadMember>>, "cart" | "account">;

const EMPTY_CART: Member["cart"] = { count: 0, subtotal: 0, lines: [] };

async function WithMember({ render }: { render: (member: Member) => ReactNode }) {
    return render(await loadMember());
}

/** waiting = มีข้อมูลส่วนตัวที่ต้องรอ → ส่งหัวเว็บเปล่าไปก่อน · ไม่มี (ผู้เยี่ยมชม) = แสดงครั้งเดียวจบ */
function MemberSlot({ waiting, render }: { waiting: Member | null; render: (member: Member) => ReactNode }) {
    return waiting ? (
        // inert: ระหว่างรอกดไม่ได้ ไม่อย่างนั้นเมนูที่เพิ่งเปิดจะปิดเองตอนของจริงมาแทน · contents = ไม่กระทบตำแหน่ง sticky
        <Suspense fallback={<div inert className="contents">{render(waiting)}</div>}>
            <WithMember render={render} />
        </Suspense>
    ) : (
        render({ cart: EMPTY_CART, account: null })
    );
}

/**
 * ผู้ช่วยหน้าเว็บ + ค่าของมัน (public/assistant/widget.js อ่าน #vixie-config ครั้งเดียวตอนเริ่ม)
 * สคริปต์อยู่คู่กับค่าเสมอ: เข้าร้านต่อจากหน้าล็อกอิน สคริปต์จะไม่เริ่มก่อนค่ามาถึง (ไม่งั้นปุ่มติดต่อหาย)
 */
async function Assistant({ config }: { config: Record<string, unknown> }) {
    const { username, code } = (await hasOwner()) ? await loadMember() : { username: "", code: "" };
    return (
        <>
            <script
                type="application/json"
                id="vixie-config"
                dangerouslySetInnerHTML={{ __html: JSON.stringify({ username, account: code, ...config }).replace(/</g, "\\u003c") }}
            />
            <Script src="/assistant/widget.js" strategy="lazyOnload" />
        </>
    );
}

/** Header / Contact & Footer / Mobile Nav เปิด-ปิดได้จากหลังบ้าน (site_sections) */
export default async function ShopLayout({ children }: { children: ReactNode }) {
    // หน้าแรกใช้ getContent() เดียวกันกับป๊อปอัป เริ่มโหลดแบนเนอร์พร้อมกับค่าร้าน
    const content = getContent().catch(() => null);
    const [sections, settings, owner, signedIn] = await Promise.all([
        getSections(),
        getSettings(),
        hasOwner(),
        hasAccessToken(),
    ]);
    const on = (key: string) => sections.find((s) => s.key === key)?.enabled !== false;
    // ระหว่างรอ: คนที่ล็อกอินเห็นปุ่มบัญชี/กระเป๋าในตำแหน่งเดิม (ไม่กระพริบเป็นปุ่มเข้าสู่ระบบ)
    const waiting: Member | null = owner
        ? {
              cart: EMPTY_CART,
              account: signedIn
                  ? { name: "…", avatar: null, hidden: hiddenAccountSections(settings.features, null), balance: null, showBackOffice: false }
                  : null,
          }
        : null;
    const shortcuts = storeShortcuts(settings);
    const bottomNav = on("mobile_nav");
    // หน้าแรกแบบ market (ร้านแน่น) → หัวเว็บ/ลิ้นชัก/แถบล่างแบบร้านแน่น
    const homeDesign = parseHomeDesign(settings.home_design);
    const marketDesign = homeDesign.template === "market"
        ? resolveHomeDesign(homeDesign, surfaceTheme(settings.theme, "store"))
        : null;
    // แถบเมนูล่างแบบ matte/glass มีวงกลมลอยสูงขึ้นมา → เว้นที่ด้านล่างเพิ่ม (components/layout/mobile-bottom-nav.tsx)
    const tabBubble = normalizeUi(settings.ui).tab_bar !== "classic";

    // กล่องเพลงประจำร้าน (ตั้งที่ /admin/settings/music) → components/music/music-dock.tsx (ปุ่มขึ้นหลังหน้าโหลดเสร็จ · แหล่ง file/melody = ปุ่มเครื่องดนตรี)
    const music = settings.music;
    const musicOn = Boolean(
        music?.enabled &&
        (music.source === "melody"
            ? true
            : music.source === "file"
              ? Boolean(music.songs?.length || music.audio_url)
              : (music.playlist?.length ?? 0) + (music.festive?.length ?? 0) > 0),
    );
    const musicRight = music?.position === "bottom-right";
    const homePath = homeChannel(settings)?.href ?? "/";

    // ช่องทางติดต่อ + ปุ่มเลือกเอฟเฟกต์ ย้ายไปอยู่ในผู้ช่วยแล้ว (แทนปุ่มลอยเดิม) · กล่องเพลงยังลอยแยกเหมือนเดิม
    const fx = settings.effects ?? DEFAULT_EFFECTS;
    // เรียก API บนโดเมนร้านนี้เท่านั้น ศูนย์เช่ามีหน้าใช้งานแยก
    const showAssistant = !process.env.RENTAL_PORTAL;
    const assistantConfig = {
        contact: contactChannels(settings.contact).map((c) => ({
            label: c.label,
            href: channelHref(c),
            external: c.type !== "phone" && c.type !== "email",
        })),
        effects:
            hasAnyEffect(fx) && fx.allow_customer
                ? { list: EFFECT_LIST, homeOnly: fx.scope === "home" ? homePath : null }
                : null,
    };

    const maintenance = settings.maintenance;
    // ต้องรู้ว่าเป็นทีมงานไหมเฉพาะตอนปิดปรับปรุง ปกติไม่ต้องรอ
    const isStaff = maintenance?.enabled ? canAccessBackOffice(await getActor()) : false;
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
                <p className="bg-destructive px-4 py-1.5 text-center text-xs font-medium text-destructive-foreground">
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
                <MemberSlot waiting={waiting} render={({ cart, account }) => <SiteHeader
                    cart={cart}
                    account={account}
                    bottomNav={bottomNav}
                    // ร้านแน่น → หัวเว็บพาสเทล + ลิ้นชักมือถือแบบมีการ์ดสมาชิก (site-header.tsx)
                    //   home_design.header: bar (ค่าเริ่มต้น) = แถวเดียว · stack = 3 ชั้น
                    pastel={Boolean(marketDesign)}
                    stacked={marketDesign?.header === "stack"}
                    mascot={marketDesign ? signupImageUrl(marketDesign.signup_image_path) : null}
                    topbar={marketDesign?.topbar}
                    topbarRight={marketDesign?.topbar_right}
                />} />
            ) : (
                <div className="container-page flex items-center justify-end gap-1">
                    <StoreSearch shortcuts={shortcuts} />
                    <div className={bottomNav ? "hidden lg:block" : undefined}>
                        <MemberSlot waiting={waiting} render={({ account }) => <AccountMenu account={account} variant="label" />} />
                    </div>
                </div>
            )}
            {maintenance?.orders_paused && !maintenance.enabled && (
                <OrdersPausedBar message={maintenance.orders_message} />
            )}
            {on("live_ticker") && (
                <Suspense fallback={null}>
                    <StoreActivity pastel={marketDesign?.header === "stack"} />
                </Suspense>
            )}
            <main
                id="main"
                className={
                    bottomNav && !on("contact_footer")
                        ? // แถบกระจกร้านแน่นก็มีตะกร้าวงกลมลอยขึ้นมา → เว้นที่เท่าแบบ matte/glass
                          tabBubble || marketDesign
                            ? "pb-[calc(max(.75rem,env(safe-area-inset-bottom))+5.75rem)] lg:pb-0"
                            : "pb-[calc(max(.75rem,env(safe-area-inset-bottom))+4rem)] lg:pb-0"
                        : undefined
                }
            >
                <BackButton wrap="container-page pt-4" />
                {children}
            </main>
            {on("contact_footer") && <SiteFooter />}
            {bottomNav && (
                <MemberSlot waiting={waiting} render={({ cart, account }) => <MobileBottomNav
                    cart={cart}
                    account={account}
                    shortcuts={shortcuts}
                    rewards={isOn(settings.features, "rewards")}
                    // หน้าแรกแบบ market (ร้านแน่น) → แถบกระจก ตะกร้าอยู่กลาง ไอคอนนูนตามเมาส์ (mobile-bottom-nav.tsx)
                    variant={marketDesign ? "market" : "default"}
                />} />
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
            <Suspense fallback={null}>
                <StoreAnnouncement content={content} />
            </Suspense>
            {showAssistant && (
                <Suspense fallback={null}>
                    <Assistant config={assistantConfig} />
                </Suspense>
            )}
        </>
    );
}
