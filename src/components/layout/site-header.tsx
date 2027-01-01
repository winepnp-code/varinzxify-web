import { LayoutDashboard, Receipt, Search, Sparkles, Wallet } from "lucide-react";
import Link from "next/link";

import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { MarketMenu } from "@/components/layout/market-menu";
import { MarketNav } from "@/components/layout/market-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SiteUpdateBell } from "@/components/layout/site-update-bell";
import { StoreSearch } from "@/components/layout/store-search";
import { MusicRestore } from "@/components/music/music-restore";
import { AnimatedLogo } from "@/components/ui/animated-logo";
import { Tip } from "@/components/ui/overlay";
import { openChannels, storeShortcuts } from "@/lib/channels";
import { getSettings } from "@/lib/data";
import { helpLink, isOn, routeOff } from "@/lib/features";
import { navLinks } from "@/lib/nav-links";
import { desktopNav, storeNav } from "@/lib/store-nav";
import { publicImageUrl } from "@/lib/storage-url";
import { normalizeTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

import { DesktopNav } from "./desktop-nav";
import { StoreDrawerNav } from "./store-drawer-nav";

/** bottomNav = เปิดเมนูล่างมือถืออยู่ (มีปุ่มตะกร้าแล้ว) → ซ่อนปุ่มตะกร้าบนหัวเว็บในจอเล็ก ไม่ให้มี 2 ปุ่ม ← app/(main)/layout.tsx */
export async function SiteHeader({
    cart,
    bottomNav = false,
    account = null,
    preview = false,
    pastel = false,
    mascot = null,
    topbar = [],
    topbarRight = [],
    stacked = false,
}: {
    cart: CartDrawerData;
    bottomNav?: boolean;
    account?: AccountMenuData | null;
    preview?: boolean;
    /** หน้าแรกแบบร้านแน่น (market) → หัวเว็บไล่สีพาสเทล ← app/(main)/layout.tsx */
    pastel?: boolean;
    /** รูปการ์ดสมาชิกในลิ้นชักมือถือของร้านแน่น (market-menu.tsx) */
    mascot?: string | null;
    /** ข้อความแถบบนสุดของร้านแน่น (home_design.topbar ตั้งที่หลังบ้าน · ว่าง = ไม่แสดงแถบ) */
    topbar?: { label: string; href: string }[];
    /** ลิงก์ด้านขวาของแถบบนสุด (home_design.topbar_right · ค่าเริ่มต้น ช่วยเหลือ / ติดต่อเรา) */
    topbarRight?: { label: string; href: string }[];
    /** ร้านแน่น: true = หัวเว็บ 3 ชั้นแบบเดิม · false = แถวเดียว (โลโก้ซ้าย เมนู ไอคอนขวา) ← home_design.header */
    stacked?: boolean;
}) {
    const settings = await getSettings();
    // เมนูหน้าร้านชุดเดียว (lib/store-nav.ts): มือถือแสดงทุกหมวดใน Drawer · คอมแสดงหน้าสำคัญ + "ช่วยเหลือ" + "เพิ่มเติม"
    const sections = storeNav(settings, account);
    // แท็บหัวเว็บคอม: แอดมินเลือก + เรียงเองที่ /admin/settings/channels → lib/nav-links.ts
    const desktop = desktopNav(sections, navLinks(settings, "header"));
    const shortcuts = storeShortcuts(settings);
    const balance = account?.balance ?? null;
    const showWallet = account && !account.hidden.includes("wallet");
    const logo = publicImageUrl(settings.store.logo_path);
    // ลูกค้าซ่อนปุ่มเพลงได้เฉพาะแบบเครื่องดนตรี → มีปุ่มเปิดกลับในเมนู (components/music/music-restore.tsx)
    const musicRestore = Boolean(
        settings.music?.enabled && (settings.music.source === "file" || settings.music.source === "melody"),
    );
    const { features } = settings;
    // ร้านแน่น: แถบบนสุดบอกจุดเด่นร้าน (จอคอม) ข้อความจากหลังบ้าน · ซ่อนลิงก์ของฟังก์ชันที่ปิดไว้ (lib/features.ts)
    //   /register ซ่อนเมื่อเข้าระบบแล้ว · /account/coupons ซ่อนเมื่อปิดคูปอง
    const visible = ({ href }: { href: string }) => {
        const route = href.split(/[?#]/)[0];
        if (!href) return true;
        if (route === "/register") return !account && isOn(features, "membership");
        if (route === "/account/coupons" && !isOn(features, "coupons")) return false;
        return !routeOff(features, href);
    };
    const perks = topbar.filter(visible);
    const help = topbarRight.filter(visible);
    // หัวเว็บ 3 ชั้น (แถบบนสุด + ช่องค้นหากลาง + แถวเมนูหมวด) ใช้เฉพาะร้านแน่นที่ตั้ง header = stack
    const stack = pastel && stacked;
    return (
        <header
            data-store-header
            // พื้นไล่สีพาสเทลเฉพาะหัวเว็บ 3 ชั้น · แถวเดียวใช้พื้นเรียบแบบหัวเว็บหลัก (ตามรูปอ้างอิงของเจ้าของร้าน)
            className={
                stack
                    ? "sticky top-0 z-40 border-b border-primary/10 bg-linear-to-r from-pastel-lavender/80 via-card/90 to-pastel-pink/80 backdrop-blur-md"
                    : "sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70"
            }
        >
            {stack && perks.length + help.length > 0 && (
                <div className="hidden bg-primary/10 text-[13px] text-foreground/80 lg:block">
                    <div className="container-page flex h-8 items-center gap-4">
                        <ul className="flex min-w-0 flex-1 items-center justify-center gap-5">
                            {perks.map(({ href, label }, index) => (
                                <li key={`${label}-${index}`} className="flex items-center gap-5 whitespace-nowrap">
                                    {index === 0 && <Sparkles className="size-3.5 text-primary" aria-hidden="true" />}
                                    {href ? <Link href={href} prefetch={false} className="hover:text-primary">{label}</Link> : label}
                                    {index < perks.length - 1 && <span aria-hidden="true" className="h-3 w-px bg-foreground/20" />}
                                </li>
                            ))}
                        </ul>
                        {help.length > 0 && (
                            <nav aria-label="ลิงก์ช่วยเหลือ" className="flex shrink-0 gap-4">
                                {help.map(({ href, label }, index) =>
                                    href ? (
                                        <Link key={`${label}-${index}`} href={href} prefetch={false} className="hover:text-primary">{label}</Link>
                                    ) : (
                                        <span key={`${label}-${index}`}>{label}</span>
                                    ),
                                )}
                            </nav>
                        )}
                    </div>
                </div>
            )}
            {/* ร้านแน่นแถวเดียว: เต็มความกว้างจอ → โลโก้ชิดซ้าย ปุ่มบัญชีชิดขวา เมนูกลางมีที่หายใจ (เนื้อหาหน้าแรกยังกว้าง 89rem เหมือนเดิม) */}
            <div
                inert={preview}
                data-brand-row
                className={cn(
                    "flex h-16 min-w-0 items-center min-[360px]:gap-1 sm:gap-2 lg:gap-6",
                    pastel && !stack
                        ? "w-full px-[clamp(0.75rem,2.5vw,2.5rem)]"
                        : "container-page px-2 sm:px-6",
                )}
            >
                {/* เมนูมือถือ (Drawer) → mobile-nav.tsx · จอใหญ่ใช้ nav ด้านล่างแทน */}
                <MobileNav title="เมนูหลัก" className="shrink-0 lg:hidden">
                    {pastel ? (
                        // ร้านแน่น: ลิ้นชักแบบรูปอ้างอิง (market-menu.tsx) · เทมเพลตอื่นใช้เมนูกลาง (StoreDrawerNav)
                        <MarketMenu
                            data={{
                                channels: openChannels(settings).map(({ key, href, label, icon }) =>
                                    key === "shop" ? { key, href: "/products?kind=app", label: "แอปพรีเมียม", icon: "crown" } : { key, href, label, icon }),
                                promotions: isOn(features, "promotions") && !routeOff(features, "/promotions"),
                                favorites: isOn(features, "favorites"),
                                membership: isOn(features, "membership") && !routeOff(features, "/membership"),
                                help: helpLink(features),
                                contact: !routeOff(features, "/contact"),
                                mascot,
                                loggedIn: Boolean(account),
                                backOffice: Boolean(account?.showBackOffice),
                            }}
                        />
                    ) : (
                    <StoreDrawerNav
                        sections={sections}
                        signedIn={Boolean(account)}
                        backOffice={Boolean(account?.showBackOffice)}
                        footer={
                            (account || musicRestore) && (
                            <>
                                {account && (
                                    <Link href="/account" className="flex min-h-12 items-center rounded-xl px-3 text-[15px] hover:bg-muted">
                                        บัญชีของฉัน
                                    </Link>
                                )}
                                {musicRestore && <MusicRestore variant="row" />}
                            </>
                            )
                        }
                    />
                    )}
                </MobileNav>
                <Link
                    href="/"
                    prefetch={false}
                    // คอม: ห้ามโลโก้หด (เดิมโดนเมนูเบียดจนชื่อร้านเหลือ "VA") · มือถือหดได้ ตัดชื่อด้วย ...
                    className="flex min-w-0 items-center gap-1.5 font-display text-lg font-semibold tracking-tight sm:text-xl lg:shrink-0"
                    aria-label={`${settings.store.name} หน้าแรก`}
                >
                    {/* โลโก้ + ชื่อร้านมีแอนิเมชัน (ตั้งค่าที่หลังบ้าน → ธีม → แอนิเมชันโลโก้) → components/ui/animated-logo.tsx */}
                    <AnimatedLogo name={settings.store.name} logo={logo} settings={normalizeTheme(settings.theme).logo_anim} />
                </Link>

                {/* หัวเว็บ 3 ชั้นใช้แถวเมนูหมวดใต้หัวเว็บ (market-nav.tsx) แทนเมนูบนแถวโลโก้ */}
                {!stack && <DesktopNav main={desktop.main} help={desktop.help} more={desktop.more} />}

                {/* ร้านแน่น: ช่องค้นหากลางหัวเว็บบนคอมตลอด (แทนเมนูแนวนอน → เมนูหมวดอยู่ใน MarketNav ด้านล่าง) */}
                <div data-catalog-search className={cn("mx-auto hidden min-w-0 flex-1 items-center justify-center gap-5", stack && "lg:flex")}>
                    <form
                        action="/products"
                        role="search"
                        className="flex h-10 w-full max-w-lg items-center gap-2 rounded-full border border-border bg-muted/60 px-4 focus-within:ring-2 focus-within:ring-ring"
                    >
                        <button type="submit" aria-label="ค้นหาสินค้า" className="p-1">
                            <Search aria-hidden="true" className="size-5" />
                        </button>
                        <input type="search" name="q" placeholder="ค้นหาสินค้า เกม บริการ..." aria-label="ค้นหาสินค้า"
                            className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                    </form>
                    {isOn(settings.features, "order_lookup") && (
                        <Link href="/orders" className="flex shrink-0 flex-col items-center gap-0.5 text-xs">
                            <Receipt className="size-5" aria-hidden="true" />ตรวจสอบคำสั่งซื้อ
                        </Link>
                    )}
                </div>
                <div className="ms-auto flex shrink-0 items-center min-[360px]:gap-0.5 sm:gap-1 lg:gap-2">
                    {/* ปุ่มไอคอนล้วน: ชี้เมาส์ขึ้นชื่อหน้า (Tip จากชุด UI → components/ui/overlay/tooltip.tsx) */}
                    {account?.showBackOffice && (
                        <Tip content="หลังบ้าน" side="bottom">
                            <Link
                                href="/admin"
                                aria-label="จัดการหลังบ้าน"
                                className="hidden size-11 place-items-center rounded-full hover:bg-muted xl:grid"
                            >
                                <LayoutDashboard className="size-5" aria-hidden="true" />
                            </Link>
                        </Tip>
                    )}
                    {musicRestore && (
                        <div className="hidden lg:block">
                            <MusicRestore variant="icon" />
                        </div>
                    )}
                    {showWallet && (
                        <Tip content="กระเป๋าเงิน" side="bottom">
                            <Link
                                href="/account/wallet"
                                className={cn(
                                    "flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-medium transition sm:w-auto sm:max-w-36",
                                    pastel
                                        ? "border-transparent bg-pastel-pink/70 text-foreground hover:bg-pastel-pink"
                                        : "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15",
                                )}
                                aria-label={balance === null ? "กระเป๋าเงิน" : `กระเป๋าเงิน ยอดคงเหลือ ${formatTHB(balance)}`}
                            >
                                <Wallet className="size-4 shrink-0" aria-hidden="true" />
                                {balance !== null && (
                                    <span className="hidden truncate tabular-nums sm:inline">{formatTHB(balance)}</span>
                                )}
                            </Link>
                        </Tip>
                    )}
                    {/* หัวเว็บ 3 ชั้นมีช่องค้นหากลางบนคอมแล้ว → ปุ่มค้นหาเหลือเฉพาะมือถือ */}
                    <div className={stack ? "lg:hidden" : "contents"}>
                        <StoreSearch shortcuts={shortcuts} prefetch={Boolean(account)} />
                    </div>
                    <SiteUpdateBell isAuthenticated={Boolean(account)} />
                    <div className={bottomNav ? "hidden lg:block" : undefined}>
                        <CartDrawer cart={cart} />
                    </div>
                    <AccountMenu account={account} />
                </div>
            </div>
            {stack && <MarketNav settings={settings} />}
            <div id="store-header-menu" />
        </header>
    );
}
