import { LayoutDashboard, Store, Wallet } from "lucide-react";
import Link from "next/link";

import { AccountMenu, type AccountMenuData } from "@/components/features/account/account-menu";
import CartDrawer, { type CartDrawerData } from "@/components/features/cart/cart-drawer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SiteUpdateBell } from "@/components/layout/site-update-bell";
import { StoreSearch } from "@/components/layout/store-search";
import { MusicRestore } from "@/components/music/music-restore";
import { storeShortcuts } from "@/lib/channels";
import { getSettings } from "@/lib/data";
import { desktopNav, storeNav } from "@/lib/store-nav";
import { publicImageUrl } from "@/lib/storage-url";
import { formatTHB } from "@/lib/validators";

import { DesktopNav } from "./desktop-nav";
import { StoreDrawerNav } from "./store-drawer-nav";

/** bottomNav = เปิดเมนูล่างมือถืออยู่ (มีปุ่มตะกร้าแล้ว) → ซ่อนปุ่มตะกร้าบนหัวเว็บในจอเล็ก ไม่ให้มี 2 ปุ่ม ← app/(main)/layout.tsx */
export async function SiteHeader({
    cart,
    bottomNav = false,
    account = null,
}: {
    cart: CartDrawerData;
    bottomNav?: boolean;
    account?: AccountMenuData | null;
}) {
    const settings = await getSettings();
    // เมนูหน้าร้านชุดเดียว (lib/store-nav.ts): มือถือแสดงทุกหมวดใน Drawer · คอมแสดงหน้าสำคัญ + "เพิ่มเติม"
    const sections = storeNav(settings, account);
    const desktop = desktopNav(sections);
    const shortcuts = storeShortcuts(settings);
    const balance = account?.balance ?? null;
    const showWallet = account && !account.hidden.includes("wallet");
    const logo = publicImageUrl(settings.store.logo_path);
    // ลูกค้าซ่อนปุ่มเพลงได้เฉพาะแบบเครื่องดนตรี → มีปุ่มเปิดกลับในเมนู (components/music/music-restore.tsx)
    const musicRestore = Boolean(
        settings.music?.enabled && (settings.music.source === "file" || settings.music.source === "melody"),
    );
    return (
        <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
            <div className="container-page flex h-16 min-w-0 items-center px-2 min-[360px]:gap-1 sm:gap-2 sm:px-6 lg:gap-3">
                {/* เมนูมือถือ (Drawer) → mobile-nav.tsx · จอใหญ่ใช้ nav ด้านล่างแทน */}
                <MobileNav title="เมนูหลัก" className="shrink-0 lg:hidden">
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

                <DesktopNav main={desktop.main} more={desktop.more} />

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
                            className="flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 text-sm font-medium text-primary transition hover:bg-primary/15 sm:w-auto sm:max-w-36"
                            aria-label={balance === null ? "กระเป๋าเงิน" : `กระเป๋าเงิน ยอดคงเหลือ ${formatTHB(balance)}`}
                        >
                            <Wallet className="size-4 shrink-0" aria-hidden="true" />
                            {balance !== null && (
                                <span className="hidden truncate tabular-nums sm:inline">{formatTHB(balance)}</span>
                            )}
                        </Link>
                    )}
                    <StoreSearch shortcuts={shortcuts} />
                    <SiteUpdateBell isAuthenticated={Boolean(account)} />
                    <div className={bottomNav ? "hidden lg:block" : undefined}>
                        <CartDrawer cart={cart} />
                    </div>
                    <AccountMenu account={account} />
                </div>
            </div>
        </header>
    );
}
