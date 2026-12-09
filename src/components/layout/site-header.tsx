import { Search, ShoppingBag, UserRound, Wallet } from "lucide-react";
import Link from "next/link";

import { MobileNav } from "@/components/layout/mobile-nav";
import { getSettings } from "@/lib/data";
import { isOn, routeOff } from "@/lib/features";
import { publicImageUrl } from "@/lib/storage-url";
import { formatTHB } from "@/lib/validators";

const NAV = [
    { href: "/products", label: "สินค้าทั้งหมด" },
    { href: "/categories", label: "หมวดหมู่" },
    { href: "/promotions", label: "โปรโมชั่น" },
    { href: "/membership", label: "สมาชิก VIP" },
    { href: "/rewards", label: "สะสมดาว" },
    { href: "/orders", label: "ตรวจสอบคำสั่งซื้อ" },
];

export async function SiteHeader({ cartCount, balance = null }: { cartCount: number; balance?: number | null }) {
    const settings = await getSettings();
    const logo = publicImageUrl(settings.store.logo_path);
    return (
        <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
            <div className="container-page flex h-16 items-center gap-4">
                {/* เมนูมือถือ (Drawer) → mobile-nav.tsx · จอใหญ่ใช้ nav ด้านล่างแทน */}
                <MobileNav title="เมนูหลัก" className="-me-2 lg:hidden">
                    <nav aria-label="เมนูหลัก (มือถือ)" className="flex flex-col gap-1 pb-4">
                        {NAV.filter((n) => !routeOff(settings.features, n.href)).map((n) => (
                            <Link key={n.href} href={n.href} className="rounded-lg px-3 py-3 text-base hover:bg-muted">
                                {n.label}
                            </Link>
                        ))}
                        <Link href="/account" className="rounded-lg px-3 py-3 text-base hover:bg-muted">
                            บัญชีของฉัน
                        </Link>
                    </nav>
                </MobileNav>
                <Link
                    href="/"
                    className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight"
                    aria-label={`${settings.store.name} หน้าแรก`}
                >
                    {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- โลโก้ย่อเป็น WebP 512px ตอนอัปโหลดแล้ว
                        <img src={logo} alt="" width={36} height={36} className="size-9 rounded-2xl object-contain" />
                    ) : (
                        <span
                            aria-hidden="true"
                            className="grid size-9 place-items-center rounded-2xl bg-pastel-pink text-primary"
                        >
                            ✦
                        </span>
                    )}
                    {settings.store.name}
                </Link>

                <nav aria-label="เมนูหลัก" className="ms-4 hidden flex-1 items-center gap-1 lg:flex">
                    {NAV.filter((n) => !routeOff(settings.features, n.href)).map((n) => (
                        <Link
                            key={n.href}
                            href={n.href}
                            className="rounded-full px-3.5 py-2 text-[15px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            {n.label}
                        </Link>
                    ))}
                </nav>

                <div className="ms-auto flex items-center gap-1">
                    {balance !== null && isOn(settings.features, "wallet") && (
                        <Link
                            href="/account/wallet"
                            className="me-1 flex h-9 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 text-sm font-medium text-primary transition hover:bg-primary/15"
                            aria-label={`ยอดเงินในกระเป๋า ${formatTHB(balance)} — เติมเงิน`}
                        >
                            <Wallet className="size-4" aria-hidden="true" />
                            <span className="tabular-nums">{formatTHB(balance)}</span>
                        </Link>
                    )}
                    <Link
                        href="/products?focus=search"
                        className="grid size-11 place-items-center rounded-full hover:bg-muted"
                        aria-label="ค้นหาสินค้า"
                    >
                        <Search className="size-5" aria-hidden="true" />
                    </Link>
                    <Link
                        href="/cart"
                        className="relative grid size-11 place-items-center rounded-full hover:bg-muted"
                        aria-label={`ตะกร้าสินค้า ${cartCount} ชิ้น`}
                    >
                        <ShoppingBag className="size-5" aria-hidden="true" />
                        {cartCount > 0 && (
                            <span className="absolute right-1 top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground">
                                {cartCount}
                            </span>
                        )}
                    </Link>
                    <Link
                        href="/account"
                        className="hidden size-11 place-items-center rounded-full hover:bg-muted sm:grid"
                        aria-label="บัญชีของฉัน"
                    >
                        <UserRound className="size-5" aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </header>
    );
}
