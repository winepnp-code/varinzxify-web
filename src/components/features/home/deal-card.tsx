import { Package, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { appIconOf, topupCompany } from "@/components/features/game-topup/app-icons";
import { ProviderArt } from "@/components/features/game-topup/provider-art";
import { imageUrl } from "@/components/features/products/product-card";
import { HotBadge, isHot } from "@/components/ui/hot-badge";
import { ProductLogo } from "@/components/ui/product-logo";
import { appIconUrl, brandOf, brandTile } from "@/lib/app-icons";
import { isLocalSupabase } from "@/lib/env";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";
import type { ProductListItem } from "@api/modules/products";

import { CardClock } from "./deal-rail";

/**
 * การ์ด Flash Sale แนวนอนในแถวเลื่อน (deal-rail.tsx) ← home/store-showcase.tsx
 *   รูปกว้าง + ป้าย -% ซ้าย + ป้าย HOT ขวา · ชื่อ · ป้าย Flash Sale + นับถอยหลัง · แถบสต๊อก · ราคา · ปุ่มช้อปเลย
 *   ทุกตัวเลขมาจากข้อมูลจริง: สต๊อก/ยอดขายของสินค้า และวันจบโปรโมชันที่แอดมินตั้ง (ไม่มีข้อมูล = ไม่แสดงบรรทัดนั้น)
 */
export function DealCard({ product, agentPrice, endsAt, showStock }: {
    product: ProductListItem;
    /** ราคาตัวแทน (สตางค์) เฉพาะคนที่เป็นตัวแทน ← lib/agent-prices.ts */
    agentPrice: number | null;
    /** วันจบโปรจริงของสินค้านี้ · null = ไม่ได้ตั้งวันจบ */
    endsAt: string | null;
    showStock: boolean;
}) {
    const { from_price_satang: low, to_price_satang: high, original_price_satang: original, stock_total: stock, sold_count: sold } = product;
    const soldOut = product.status === "out_of_stock" || stock === 0;
    const preorder = product.sale_badge === "preorder" || product.sale_badge === "made_to_order";
    const agent = agentPrice != null && low != null && agentPrice < low ? agentPrice : null;
    const price = agent ?? low;
    const struck = agent != null ? low : original != null && low != null && original > low ? original : null;
    const discount = original != null && low != null && original > low ? Math.round((1 - low / original) * 100) : 0;
    const company = topupCompany(product) ?? undefined; // เกม/บัตรเติมเงิน → รูปเกมชุดเดียวกับหน้า /games
    const src = product.image ? imageUrl(product.image.storage_path) : appIconUrl(product) ?? appIconOf(company);
    const brand = brandOf(product);
    const count = (n: number) => n.toLocaleString("th-TH");
    const hasStock = showStock && !preorder && !soldOut && stock != null;

    return (
        <Link
            href={`/products/${product.slug}`}
            prefetch={false}
            className="group flex h-full flex-col rounded-3xl border-[1.5px] border-primary/35 bg-card p-2.5 shadow-[0_8px_20px_-8px_color-mix(in_srgb,var(--primary)_28%,transparent)] transition-colors hover:border-primary/70 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
            <div className="relative">
                <div className={cn("relative aspect-video overflow-hidden rounded-2xl bg-linear-to-br from-primary/25 via-pastel-lavender to-accent/25", soldOut && "opacity-60 grayscale")}>
                    {/* พื้นหลัง = รูปเดิมแบบเบลอ (ไม่มีรูป = ไล่สีธีม) */}
                    {src && <Image src={src} unoptimized={isLocalSupabase} alt="" fill sizes="160px" className="scale-125 object-cover opacity-60 blur-xl" />}
                    {/* กรอบจัตุรัสกลางรูปขนาดเท่ากันทุกใบ ไม่ว่ารูปที่อัปโหลดจะเป็นสัดส่วนไหนหรือไม่มีรูป */}
                    <span className="absolute inset-0 grid place-items-center">
                        <span
                            className={cn("relative grid h-[74%] aspect-square place-items-center overflow-hidden rounded-[22%] shadow-lg transition-transform duration-500 group-hover:scale-105", !brandTile(brand) && "bg-card/85")}
                            style={!src && brandTile(brand) ? { background: brandTile(brand) } : undefined}
                        >
                            {src ? (
                                <Image src={src} unoptimized={isLocalSupabase} alt={product.image?.alt ?? product.name} fill sizes="200px" className="object-cover" />
                            ) : company ? (
                                <ProviderArt company={company} name={product.name} />
                            ) : (
                                <ProductLogo icon={product.icon || (brand ? `brand:${brand}` : null)} categoryIcon={product.category?.icon} className="size-[64%]" />
                            )}
                        </span>
                    </span>
                    {discount > 0 && (
                        <span className="absolute left-0 top-0 rounded-br-2xl rounded-tl-2xl bg-primary px-3 py-1 text-sm font-extrabold text-primary-foreground shadow-md">
                            -{discount}%
                        </span>
                    )}
                </div>
                {/* ป้าย HOT มุมขวาบน คู่กับป้าย -% ซ้ายบน · ดีลขึ้นทุกใบที่ยังไม่หมด แต่อ่านออกเสียงว่า "สินค้าขายดี" เฉพาะที่ขายถึงเกณฑ์ */}
                {!soldOut && <HotBadge decorative={!isHot(product)} className="absolute -right-2 -top-2 w-[30%] max-w-24 rotate-[-8deg]" />}
            </div>
            <div className="flex flex-1 flex-col gap-2 px-1 pb-0.5 pt-3">
                <h3 className="truncate text-base font-extrabold leading-snug sm:text-lg">{product.name}</h3>
                <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-2 gap-y-1 whitespace-nowrap text-xs">
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 font-semibold text-primary-foreground">
                        <Zap className="size-3 fill-current" aria-hidden="true" />Flash Sale
                    </span>
                    {endsAt && <CardClock endsAt={endsAt} />}
                </div>
                {hasStock ? (
                    <div className="grid gap-1.5 text-xs text-muted-foreground">
                        {/* แถบ = สัดส่วนที่ขายไปแล้ว: ขายแล้ว ÷ (ขายแล้ว + คงเหลือ) */}
                        <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${(sold / (sold + stock)) * 100}%` }} />
                        </span>
                        <span className="truncate">
                            เหลืออีก <b className="text-foreground">{count(stock)}</b> ชิ้น{sold > 0 && ` · ขายแล้ว ${count(sold)} ชิ้น`}
                        </span>
                    </div>
                ) : (
                    <span className="truncate text-xs text-muted-foreground">
                        {sold > 0 ? `ขายแล้ว ${count(sold)} ชิ้น` : product.category?.name}
                    </span>
                )}
                <div className="mt-auto">
                    {agent != null && <span className="block text-[11px] font-medium text-primary">ราคาตัวแทน</span>}
                    <p className="flex min-w-0 items-baseline gap-2 whitespace-nowrap">
                        <span className={cn("text-2xl font-extrabold tracking-tight", soldOut ? "text-muted-foreground" : "text-primary")}>
                            {agent == null && low != null && high != null && high > low && <span className="mr-1 text-xs font-semibold">เริ่ม</span>}
                            {price === null ? "ดูราคา" : formatTHB(price)}
                        </span>
                        {struck != null && <del className="truncate text-sm text-muted-foreground">{formatTHB(struck)}</del>}
                    </p>
                </div>
                <span className={cn("flex min-h-11 items-center justify-center gap-1.5 rounded-2xl text-sm font-bold transition-[filter] sm:text-base",
                    soldOut ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground group-hover:brightness-110")}>
                    {soldOut ? <Package className="size-4" aria-hidden="true" /> : <Zap className="size-4 fill-current" aria-hidden="true" />}
                    {soldOut ? "สินค้าหมด" : preorder || price === null ? "ดูสินค้า" : "ช้อปเลย"}
                </span>
            </div>
        </Link>
    );
}
