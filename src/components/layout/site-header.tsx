import { ChevronDown, LayoutDashboard, Receipt, Search, Sparkles, Store, Wallet } from "lucide-react";
import Link from "next/link";

import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { MarketMenu } from "@/components/layout/market-menu";
import { MarketNav } from "@/components/layout/market-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SiteUpdateBell } from "@/components/layout/site-update-bell";
import { StoreSearch } from "@/components/layout/store-search";
import { MusicRestore } from "@/components/music/music-restore";
import { Popover, PopoverClose } from "@/components/ui/overlay";
import { channelOn, openChannels, storeShortcuts } from "@/lib/channels";
import { getSettings } from "@/lib/data";
import { isOn, routeOff } from "@/lib/features";
import { publicImageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";

// เมนูทั่วไป (ซ่อนตามระบบที่ปิดใน lib/features.ts)
//   shop: true = เป็นของช่องทาง "ร้านค้า" ปิดช่องทางแล้วซ่อน
//   more: true = จอคอมย้ายไปอยู่ในปุ่ม "เพิ่มเติม" (เมนูยาวเกินเมื่อมีหลายช่องทางขาย) · มือถือแสดงครบใน Drawer
type NavLink = { href: string; label: string; shop?: boolean; more?: boolean };
const NAV: NavLink[] = [
    { href: "/products", label: "สินค้าทั้งหมด", shop: true },
    { href: "/categories", label: "หมวดหมู่", shop: true, more: true },
    { href: "/promotions", label: "โปรโมชั่น" },
    { href: "/membership", label: "สมาชิก VIP", more: true },
    { href: "/rewards", label: "สะสมดาว", more: true },
    { href: "/orders", label: "ตรวจสอบคำสั่งซื้อ", more: true },
];

/**
 * เมนูบนสุด = ช่องทางขายที่เปิด (เติมเงิน / เติมเกม / ฟอนต์ → lib/channels.ts) ตามด้วยเมนูทั่วไป
 * แอดมินเปิด/ปิดช่องทางที่ /admin/settings/channels
 */
function navLinks(settings: Awaited<ReturnType<typeof getSettings>>): NavLink[] {
    const shopOn = channelOn(settings, "shop");
    const channels = openChannels(settings)
        .filter((c) => c.key !== "shop") // ร้านค้าใช้ลิงก์ "สินค้าทั้งหมด" ใน NAV อยู่แล้ว
        .map((c) => ({ href: c.href, label: c.label }));
    const rest = NAV.filter((n) => (shopOn || !n.shop) && !routeOff(settings.features, n.href));
    return [...rest.slice(0, shopOn ? 1 : 0), ...channels, ...rest.slice(shopOn ? 1 : 0)];
}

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
}) {
    const settings = await getSettings();
    const links = navLinks(settings);
    if ("discord_gift_available" in settings && settings.discord_gift_available) {
        links.push({ href: "/discord-gifts", label: "ของตกแต่ง Discord", more: true });
    }
    const primaryLinks = links.filter((link) => !link.more).slice(0, 3);
    const extraLinks = links.filter((link) => !primaryLinks.includes(link));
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
    return (
        <header
            data-store-header
            className={
                pastel
                    ? "sticky top-0 z-40 border-b border-primary/10 bg-linear-to-r from-pastel-lavender/80 via-card/90 to-pastel-pink/80 backdrop-blur-md"
                    : "sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70"
            }
        >
            {pastel && perks.length + help.length > 0 && (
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
            <div inert={preview} data-brand-row className="container-page flex h-16 min-w-0 items-center px-2 min-[360px]:gap-1 sm:gap-2 sm:px-6 lg:gap-3">
                {/* เมนูมือถือ (Drawer) → mobile-nav.tsx · จอใหญ่ใช้ nav ด้านล่างแทน */}
                <MobileNav title="เมนูหลัก" className="shrink-0 lg:hidden">
                    {pastel ? (
                        <MarketMenu
                            data={{
                                channels: openChannels(settings).map(({ key, href, label, icon }) =>
                                    key === "shop" ? { key, href: "/products?kind=app", label: "แอปพรีเมียม", icon: "crown" } : { key, href, label, icon }),
                                promotions: isOn(features, "promotions") && !routeOff(features, "/promotions"),
                                favorites: isOn(features, "favorites"),
                                membership: isOn(features, "membership") && !routeOff(features, "/membership"),
                                contact: !routeOff(features, "/contact"),
                                mascot,
                                loggedIn: Boolean(account),
                                backOffice: Boolean(account?.showBackOffice),
                            }}
                        />
                    ) : (
                    <nav aria-label="เมนูหลัก (มือถือ)" className="flex flex-col gap-1 pb-4">
                        {account?.showBackOffice && (
                            <Link
                                href="/admin"
                                className="mb-2 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-3 font-semibold text-primary"
                            >
                                <LayoutDashboard className="size-5" aria-hidden="true" />
                                จัดการหลังบ้าน
                            </Link>
                        )}
                        {links.map((n) => (
                            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-3 text-base hover:bg-muted">
                                {n.label}
                            </Link>
                        ))}
                        <Link
                            href={account ? "/account" : "/login?next=%2Faccount"}
                            className="rounded-lg px-3 py-3 text-base hover:bg-muted"
                        >
                            {account ? "บัญชีของฉัน" : "เข้าสู่ระบบ"}
                        </Link>
                        {musicRestore && <MusicRestore variant="row" />}
                    </nav>
                    )}
                </MobileNav>
                <Link
                    href="/"
                    className="flex min-w-0 items-center gap-1.5 font-display text-lg font-semibold tracking-tight sm:text-xl"
                    aria-label={`${settings.store.name} หน้าแรก`}
                >
                    {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- โลโก้ย่อเป็น WebP 512px ตอนอัปโหลดแล้ว
                        <img
                            src={logo}
                            alt=""
                            width={36}
                            height={36}
                            className="size-8 shrink-0 rounded-2xl object-contain sm:size-9"
                        />
                    ) : (
                        <span
                            aria-hidden="true"
                            className="grid size-8 shrink-0 place-items-center rounded-2xl bg-pastel-pink text-primary sm:size-9"
                        >
                            <Store className="size-5" />
                        </span>
                    )}
                    <span className="truncate">{settings.store.name}</span>
                </Link>

                <nav aria-label="เมนูหลัก" className={cn("hidden flex-1 items-center gap-1", !pastel && "lg:flex")}>
                    {primaryLinks.map((n) => (
                        <Link
                            key={n.href}
                            href={n.href}
                            className="whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            {n.label}
                        </Link>
                    ))}
                    {extraLinks.length > 0 && (
                        // เมนูรอง → Popover ของชุด UI (components/ui/overlay/popover.tsx)
                        <Popover
                            label="เมนูเพิ่มเติม"
                            align="start"
                            className="w-56 p-2"
                            trigger={
                                <button
                                    type="button"
                                    className="flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    เพิ่มเติม
                                    <ChevronDown className="size-4" aria-hidden="true" />
                                </button>
                            }
                        >
                            <div className="flex flex-col">
                                {extraLinks.map((n) => (
                                    <PopoverClose asChild key={n.href}>
                                        <Link href={n.href} className="rounded-lg px-3 py-2.5 text-sm hover:bg-muted">
                                            {n.label}
                                        </Link>
                                    </PopoverClose>
                                ))}
                            </div>
                        </Popover>
                    )}
                </nav>

                {/* ร้านแน่น: ช่องค้นหากลางหัวเว็บบนคอมตลอด (แทนเมนูแนวนอน → เมนูหมวดอยู่ใน MarketNav ด้านล่าง) */}
                <div data-catalog-search className={cn("mx-auto hidden min-w-0 flex-1 items-center justify-center gap-5", pastel && "lg:flex")}>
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
                <div className="ms-auto flex shrink-0 items-center min-[360px]:gap-0.5 sm:gap-1">
                    {account?.showBackOffice && (
                        <Link
                            href="/admin"
                            aria-label="จัดการหลังบ้าน"
                            className="hidden size-11 place-items-center rounded-full hover:bg-muted xl:grid"
                        >
                            <LayoutDashboard className="size-5" aria-hidden="true" />
                        </Link>
                    )}
                    {musicRestore && (
                        <div className="hidden lg:block">
                            <MusicRestore variant="icon" />
                        </div>
                    )}
                    {showWallet && (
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
                    )}
                    {/* ร้านแน่นมีช่องค้นหากลางหัวเว็บบนคอมแล้ว → ปุ่มค้นหาเหลือเฉพาะมือถือ */}
                    <div className={pastel ? "lg:hidden" : "contents"}>
                        <StoreSearch shortcuts={storeShortcuts(settings)} />
                    </div>
                    <SiteUpdateBell isAuthenticated={Boolean(account)} />
                    <div className={bottomNav ? "hidden lg:block" : undefined}>
                        <CartDrawer cart={cart} />
                    </div>
                    <AccountMenu account={account} />
                </div>
            </div>
            {pastel && <MarketNav settings={settings} />}
            <div id="store-header-menu" />
        </header>
    );
}
