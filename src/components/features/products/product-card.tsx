import { BadgePlus, CalendarDays, Crown, Eye, Flame, PackageCheck, PackageX, ShoppingBag, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { ProductLogo } from "@/components/ui/product-logo";
import { DealTimer } from "@/components/features/products/deal-timer";
import { getAgentPrices } from "@/lib/agent-prices";
import { getSettings } from "@/lib/data";
import { appIconUrl, brandOf, brandTile } from "@/lib/app-icons";
import { publicEnv } from "@/lib/env";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";
import type { ResolvedHomeDesign } from "@/lib/home-design";
import type { ProductListItem } from "@api/modules/products";

const TINTS = ["bg-pastel-pink", "bg-pastel-lavender", "bg-pastel-mint", "bg-pastel-peach", "bg-pastel-sky"];

export function imageUrl(path: string) {
    return `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${path}`;
}

export function ProductCard({
    product,
    priority = false,
    presentation = "standard",
    actionLabel,
    showStock = false,
    agentPrice = null,
    dealEndsAt = null,
}: {
    product: ProductListItem;
    priority?: boolean;
    presentation?: ResolvedHomeDesign["card"];
    actionLabel?: string;
    showStock?: boolean;
    /** ราคาตัวแทนต่ำสุด (สตางค์) เฉพาะคนที่เป็นตัวแทน ← lib/agent-prices.ts · null = ราคาปลีก */
    agentPrice?: number | null;
    /** เวลาจบ Flash Sale → แถบนับถอยหลังใต้ราคา (ดีลพิเศษหน้าแรก store-showcase.tsx) */
    dealEndsAt?: string | null;
}) {
    const tint = TINTS[product.name.length % TINTS.length];
    const discount =
        product.original_price_satang &&
        product.from_price_satang &&
        product.original_price_satang > product.from_price_satang
            ? Math.round((1 - product.from_price_satang / product.original_price_satang) * 100)
            : null;
    const hot = product.sold_count >= 50;
    const isNew = Date.now() - new Date(product.created_at).getTime() < 14 * 86_400_000;
    const purchase = presentation === "purchase";
    const soldOut = product.status === "out_of_stock" || (purchase && product.stock_total === 0);
    const imgSizes = presentation === "compact" ? "96px" : `(min-width: 1024px) ${actionLabel ? 370 : 270}px, (min-width: 640px) 33vw, 50vw`;

    // การ์ดขาย → PurchaseCard (ด้านล่าง) · แบบอื่นใช้โค้ดเดิม
    if (purchase) {
        return (
            <PurchaseCard product={product} priority={priority} soldOut={soldOut} hot={hot} discount={discount}
                showStock={showStock} agentPrice={agentPrice} dealEndsAt={dealEndsAt} sizes={imgSizes} />
        );
    }

    return (
        <Link
            href={`/products/${product.slug}`}
            prefetch={false}
            className={cn(
                "group flex flex-col gap-3 rounded-xl border border-border bg-card p-2.5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-ring/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                actionLabel && "h-full",
                presentation === "compact" && "flex-row items-start gap-2",
                presentation === "cover" && "gap-2 overflow-hidden p-0 pb-2",
            )}
        >
            <div className={cn(
                "relative aspect-[4/3] overflow-hidden rounded-lg", tint,
                presentation === "compact" && "aspect-square w-[30%] max-w-24 shrink-0",
                presentation === "cover" && "aspect-video rounded-none",
            )}>
                {product.image ? (
                    <Image
                        src={imageUrl(product.image.storage_path)}
                        alt={product.image.alt ?? product.name}
                        fill
                        sizes={imgSizes}
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        priority={priority}
                    />
                ) : (
                    // ไม่มีรูป → โลโก้แอป/ไอคอนหมวด (ui/product-logo.tsx)
                    <span className="absolute inset-0 grid place-items-center">
                        <ProductLogo
                            icon={product.icon}
                            categoryIcon={product.category?.icon}
                            className={cn("size-14 transition-transform duration-500 group-hover:scale-105", presentation === "compact" && "size-1/2")}
                        />
                    </span>
                )}
                <span className={cn("absolute left-2 top-2 flex flex-col items-start gap-1", presentation === "compact" && "sr-only")}>
                    {discount && <Badge tone="peach">-{discount}%</Badge>}
                    {hot && <Badge tone="pink">
                            <Flame className="size-3" aria-hidden="true" /> ขายดี
                        </Badge>}
                    {isNew && !hot && <Badge tone="mint">
                            <BadgePlus className="size-3" aria-hidden="true" /> ใหม่
                        </Badge>}
                    {product.sale_badge === "preorder" && <Badge tone="lavender">พรีออเดอร์</Badge>}
                    {product.sale_badge === "made_to_order" && <Badge tone="lavender">สั่งทำ</Badge>}
                    {/* ของค้างสต๊อกที่ระบบดันขาย: ข้อความแอดมินตั้ง (api products/clearance.ts) */}
                    {product.clearance_badge && (
                        <Badge className="bg-primary text-primary-foreground shadow-sm">
                            <PackageCheck className="size-3" aria-hidden="true" /> {product.clearance_badge}
                        </Badge>
                    )}
                </span>
                {soldOut && presentation !== "compact" && (
                    <Badge tone="neutral" className="absolute right-2 top-2">
                        สินค้าหมด
                    </Badge>
                )}
            </div>
                <div className={cn("flex min-w-0 flex-1 flex-col gap-1 px-1.5 pb-1.5", presentation === "cover" && "px-3")}>
                    <p className="text-xs text-muted-foreground">{product.category?.name}</p>
                    <h3 className="line-clamp-1 font-sans text-[15px] font-medium">{product.name}</h3>
                    {soldOut && presentation === "compact" && <Badge tone="neutral" className="w-fit">สินค้าหมด</Badge>}
                    {product.short_description && (
                        <p className="line-clamp-1 text-sm text-muted-foreground">{product.short_description}</p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
                        <span className="text-sm">
                            <span className="text-muted-foreground">เริ่ม </span>
                            <Price satang={product.from_price_satang} original={product.original_price_satang} />
                        </span>
                        {product.rating_count > 0 && (
                            <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                                <Star className="size-3.5 fill-current text-warning" aria-hidden="true" />
                                {product.rating_avg.toFixed(1)}
                                <span className="sr-only">คะแนนจาก {product.rating_count} รีวิว</span>
                            </span>
                        )}
                    </div>
                    {actionLabel && (
                        <span className="mt-2 w-fit rounded-full bg-primary px-3 py-1 text-center text-xs text-primary-foreground">
                            {soldOut ? "ดูรายละเอียด" : actionLabel}
                        </span>
                    )}
                </div>
        </Link>
    );
}

/**
 * การ์ดขายสินค้า (แบบพาสเทล): รูป 1:1 + ป้ายส่วนลดซ้ายบน + ริบบิ้น HOT ขวาบน
 *   ใต้รูป: ป้ายสถานะ (พร้อมส่ง/พรีออเดอร์/สั่งทำ/หมด) · ชื่อ · ราคาใหญ่ + ราคาเดิมขีดฆ่า · ปุ่มถุงช้อปปิ้งสี่เหลี่ยม
 *   ราคา: ลูกค้าทั่วไปเห็นราคาปลีก · ตัวแทนเห็นราคาตัวแทน (ราคาจริงคิดใหม่ตอนซื้อเสมอ)
 *   ทั้งใบเป็นลิงก์ไปหน้าเลือกแพ็กเกจ ไม่หยิบลงตะกร้าเองโดยไม่ได้เลือกรายการ
 * รูป: อัปโหลด → ไฟล์ไอคอนแอป (lib/app-icons.ts) → โลโก้ในกรอบสีแบรนด์บนพื้นพาสเทล
 */
function PurchaseCard({ product, priority, soldOut, hot, discount, showStock, agentPrice, dealEndsAt, sizes }: {
    product: ProductListItem; priority: boolean; soldOut: boolean; hot: boolean; discount: number | null;
    showStock: boolean; agentPrice: number | null; dealEndsAt: string | null; sizes: string;
}) {
    const { from_price_satang: low, to_price_satang: high, stock_total: stock } = product;
    const tint = TINTS[product.name.length % TINTS.length];
    const brand = brandOf(product);
    const src = product.image ? imageUrl(product.image.storage_path) : appIconUrl(product);
    const preorder = product.sale_badge === "preorder" || product.sale_badge === "made_to_order";
    const agent = agentPrice != null && low != null && agentPrice < low ? agentPrice : null;
    const price = agent ?? low;
    // ช่วงราคา: มือถือแสดงแค่ราคาเริ่ม (ที่แคบ มีปุ่มถุงข้างขวา) · จอใหญ่แสดงถึงราคาสูงสุด
    const top = price !== null && agent == null && high != null && high > price ? high : null;
    const range = price === null ? "ดูราคา" : formatTHB(price);
    const struck = agent != null ? low : product.original_price_satang != null && low != null && product.original_price_satang > low ? product.original_price_satang : null;
    const count = (n: number) => n.toLocaleString("th-TH");

    // ป้ายสถานะใต้รูป
    const status = soldOut
        ? { tone: "bg-muted text-muted-foreground", icon: PackageX, text: "สินค้าหมด", extra: "" }
        : preorder
          ? { tone: "bg-pastel-lavender text-primary", icon: CalendarDays,
              text: product.sale_badge === "preorder" ? "พรีออเดอร์" : "สั่งทำ", extra: product.sold_count > 0 ? ` · ขายแล้ว ${count(product.sold_count)}` : "" }
          : { tone: "bg-success/12 text-success", icon: PackageCheck,
              text: product.clearance_badge || "พร้อมส่งทันที", extra: showStock && stock != null ? ` · เหลือ ${count(stock)}` : "" };

    return (
        <Link
            href={`/products/${product.slug}`}
            prefetch={false}
            className="group flex h-full flex-col gap-2.5 rounded-3xl border border-primary/10 bg-card p-2 shadow-[0_8px_24px_color-mix(in_srgb,var(--primary)_10%,transparent)] transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-primary/30 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-2.5"
        >
            <div className={cn("relative aspect-square overflow-hidden rounded-2xl", !src && tint, soldOut && "[&>:not(.sold-tag)]:opacity-55 [&_img]:grayscale")}>
                {src ? (
                    <Image src={src} alt={product.image?.alt ?? product.name} fill sizes={sizes} priority={priority}
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                ) : (
                    // ไม่มีรูป: โลโก้ในกรอบมนสีแบรนด์ กลางพื้นพาสเทล
                    <span className="absolute inset-0 grid place-items-center">
                        <span
                            className={cn("grid size-[56%] place-items-center rounded-[24%] shadow-[0_10px_24px_color-mix(in_srgb,var(--primary)_22%,transparent)] transition-transform duration-500 group-hover:scale-105",
                                !brandTile(brand) && "bg-card/80")}
                            style={brandTile(brand) ? { background: brandTile(brand) } : undefined}
                        >
                            <ProductLogo icon={product.icon || (brand ? `brand:${brand}` : null)} categoryIcon={product.category?.icon} className="size-[64%]" />
                        </span>
                    </span>
                )}
                {discount != null && !soldOut && (
                    <span className="absolute left-2 top-2 rounded-full bg-pastel-pink px-2.5 py-0.5 text-sm font-bold text-primary shadow-sm">-{discount}%</span>
                )}
                {hot && !soldOut && (
                    <span className="absolute right-0 top-2 flex items-center gap-0.5 rounded-l-lg bg-linear-to-r from-orange-400 to-orange-600 py-0.5 pl-1.5 pr-2 text-xs font-extrabold italic text-white shadow-md">
                        <Flame className="size-3.5 fill-yellow-300 text-yellow-300" aria-hidden="true" />HOT
                    </span>
                )}
                {soldOut && (
                    <span className="sold-tag absolute inset-0 grid place-items-center">
                        <span className="rounded-lg bg-black/70 px-3 py-1.5 text-sm font-semibold text-white">สินค้าหมด</span>
                    </span>
                )}
            </div>
            <div className="flex flex-1 flex-col gap-1.5 px-1 pb-1">
                <span className={cn("flex w-fit max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold sm:text-xs", status.tone)}>
                    <status.icon className="size-3.5 shrink-0" aria-hidden="true" />
                    {/* จำนวนเหลือ/ขายแล้ว แสดงเฉพาะจอกว้าง (มือถือการ์ดแคบ) */}
                    <span className="truncate">{status.text}<span className="hidden sm:inline">{status.extra}</span></span>
                </span>
                <h3 className="flex min-w-0 items-center gap-1 text-sm font-bold sm:text-base">
                    <span className="truncate">{product.name}</span>
                    {product.is_featured && (
                        <span className="grid size-5 shrink-0 place-items-center rounded-md bg-pastel-pink text-primary" title="สินค้าแนะนำ">
                            <Crown className="size-3.5" aria-hidden="true" /><span className="sr-only">สินค้าแนะนำ</span>
                        </span>
                    )}
                </h3>
                <div className="mt-auto flex items-end justify-between gap-2">
                    <div className="min-w-0">
                        {agent != null && <span className="block text-[11px] font-medium text-primary">ราคาตัวแทน</span>}
                        <p className={cn("truncate text-lg font-extrabold leading-tight sm:text-xl", soldOut ? "text-muted-foreground" : "text-primary")}>{range}{top != null && <span className="hidden text-base sm:inline"> – {formatTHB(top)}</span>}</p>
                        {struck != null && <del className="text-xs text-muted-foreground sm:text-sm">{formatTHB(struck)}</del>}
                        {dealEndsAt && !soldOut && <DealTimer endsAt={dealEndsAt} />}
                    </div>
                    {/* ปุ่มสี่เหลี่ยม: พร้อมส่ง = ถุงช้อปปิ้ง · พรีออเดอร์ = ดูสินค้า · หมด = เทา */}
                    <span
                        aria-hidden="true"
                        className={cn("grid size-11 shrink-0 place-items-center rounded-2xl transition-transform group-hover:scale-105 sm:size-12",
                            soldOut ? "bg-muted text-muted-foreground" : "bg-linear-to-br from-primary/75 to-primary text-primary-foreground shadow-[0_6px_14px_color-mix(in_srgb,var(--primary)_25%,transparent)]")}
                    >
                        {preorder && !soldOut ? <Eye className="size-5" /> : <ShoppingBag className="size-5" />}
                    </span>
                </div>
            </div>
        </Link>
    );
}

/**
 * ตารางการ์ดขายมาตรฐาน ใช้ทุกหน้าที่แสดงรายการสินค้า (สินค้าทั้งหมด โปรโมชั่น ช่องทาง สินค้าแนะนำ หน้าแรกแบบ sections)
 * เป็น server component: ดึงราคาตัวแทนเฉพาะคนที่เป็นตัวแทน ← lib/agent-prices.ts
 */
export async function ProductGrid({ products, priorityCount = 0, showCategory = false }: { products: ProductListItem[]; priorityCount?: number; showCategory?: boolean }) {
    const [agent, settings] = await Promise.all([getAgentPrices(products.map((p) => p.id)), getSettings()]);
    const showStock = settings.product_display?.show_stock ?? false;
    return (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {soldOutLast(products).map((p, i) => (
                <li key={p.id}>
                    {showCategory && p.category?.name && <p className="mb-1 truncate px-1 text-xs font-medium text-muted-foreground">{p.category.name}</p>}
                    <ProductCard product={p} priority={i < priorityCount} presentation="purchase" agentPrice={agent[p.id] ?? null} showStock={showStock} />
                </li>
            ))}
        </ul>
    );
}

/** สินค้าหมดไปไว้ท้ายรายการ (ลำดับอื่นคงเดิม) · ใช้ที่ ProductGrid และหน้าแรก store-showcase.tsx */
export function soldOutLast<T extends Pick<ProductListItem, "status" | "stock_total">>(items: T[]): T[] {
    const out = (p: T) => p.status === "out_of_stock" || p.stock_total === 0;
    return [...items.filter((p) => !out(p)), ...items.filter(out)];
}
