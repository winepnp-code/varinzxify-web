import { BadgePlus, Flame, Package, PackageCheck, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { APP_LOGOS } from "@/components/ui/app-logos";
import { Price } from "@/components/ui/price";
import { ProductLogo } from "@/components/ui/product-logo";
import { DealTimer } from "@/components/features/products/deal-timer";
import { getAgentPrices } from "@/lib/agent-prices";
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
    const autoIcon = purchase && Object.hasOwn(APP_LOGOS, product.slug) ? `brand:${product.slug}` : null;

    return (
        <Link
            href={`/products/${product.slug}`}
            prefetch={false}
            className={cn(
                "group flex flex-col gap-3 rounded-xl border border-border bg-card p-2.5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-ring/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                actionLabel && "h-full",
                presentation === "compact" && "flex-row items-start gap-2",
                presentation === "cover" && "gap-2 overflow-hidden p-0 pb-2",
                purchase && "h-full gap-2 rounded-2xl border-border/60 p-2 shadow-[0_5px_18px_color-mix(in_srgb,var(--primary)_9%,transparent)] sm:p-3",
            )}
        >
            <div className={cn(
                "relative aspect-[4/3] overflow-hidden rounded-lg", tint,
                presentation === "compact" && "aspect-square w-[30%] max-w-24 shrink-0",
                presentation === "cover" && "aspect-video rounded-none",
                purchase && "aspect-square rounded-xl",
                purchase && !product.image && "bg-linear-to-br from-transparent to-card/70",
            )}>
                {product.image ? (
                    <Image
                        src={imageUrl(product.image.storage_path)}
                        alt={product.image.alt ?? product.name}
                        fill
                        sizes={presentation === "compact" ? "96px" : `(min-width: 1024px) ${actionLabel ? 370 : 270}px, (min-width: 640px) 33vw, 50vw`}
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        priority={priority}
                    />
                ) : (
                    // ไม่มีรูป → โลโก้แอป/ไอคอนหมวด (ui/product-logo.tsx)
                    <span className="absolute inset-0 grid place-items-center">
                        <ProductLogo
                            icon={product.icon || autoIcon}
                            categoryIcon={product.category?.icon}
                            className={cn("size-14 transition-transform duration-500 group-hover:scale-105", presentation === "compact" && "size-1/2",
                                purchase && "size-11 sm:size-14")}
                        />
                    </span>
                )}
                <span className={cn("absolute left-2 top-2 flex flex-col items-start gap-1", presentation === "compact" && "sr-only",
                    purchase && "right-1.5 left-1.5 top-1.5 [&>*]:max-w-full [&>*]:truncate")}>
                    {discount && <Badge tone="peach" className={purchase ? "bg-accent px-2 py-0.5 text-[11px] text-accent-foreground" : undefined}>-{discount}%</Badge>}
                    {hot && !purchase && <Badge tone="pink">
                            <Flame className="size-3" aria-hidden="true" /> ขายดี
                        </Badge>}
                    {/* การ์ดขายรูปเล็ก: ป้ายสถานะแค่ 1 อัน (ค้างสต๊อกมาก่อน "ใหม่") ไม่ให้บังรูป */}
                    {isNew && !hot && !(purchase && product.clearance_badge) && <Badge tone="mint">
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
                {soldOut && !purchase && presentation !== "compact" && (
                    <Badge tone="neutral" className="absolute right-2 top-2">
                        สินค้าหมด
                    </Badge>
                )}
            </div>
            {purchase ? (
                <PurchaseDetails product={product} soldOut={soldOut} showStock={showStock} agentPrice={agentPrice} dealEndsAt={dealEndsAt} />
            ) : (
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
            )}
        </Link>
    );
}

// ลิงก์ทั้งใบไปหน้าเลือกแพ็กเกจเดิม ไม่เพิ่มสินค้าลงตะกร้าโดยไม่ได้เลือกรายการ
// ราคา: ลูกค้าทั่วไปเห็นราคาปลีก · ตัวแทนเห็นราคาตัวแทนตัวใหญ่ + ราคาปลีกขีดฆ่า (ราคาจริงคิดใหม่ตอนซื้อเสมอ)
function PurchaseDetails({ product, soldOut, showStock, agentPrice, dealEndsAt }: {
    product: ProductListItem; soldOut: boolean; showStock: boolean; agentPrice: number | null; dealEndsAt: string | null;
}) {
    const { from_price_satang: low, to_price_satang: high, stock_total: stock } = product;
    const agent = agentPrice != null && low != null && agentPrice < low ? agentPrice : null;
    const retail = low === null ? "ดูราคา" : high != null && high > low ? `${formatTHB(low)} – ${formatTHB(high)}` : `${high == null ? "เริ่ม " : ""}${formatTHB(low)}`;
    const full = product.original_price_satang != null && low != null && product.original_price_satang > low ? product.original_price_satang : null;
    return (
        <div className="flex flex-1 flex-col gap-1 px-0.5 pb-1">
            <h3 className="truncate text-sm font-semibold sm:text-base">{product.name}</h3>
            <div className="mb-auto min-w-0">
                {agent != null ? (
                    <>
                        <span className="mb-0.5 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">ราคาตัวแทน</span>
                        <p className="text-lg font-bold leading-tight text-primary sm:text-xl">เริ่ม {formatTHB(agent)}</p>
                        <p className="text-xs text-muted-foreground">ปลีก <del>{retail}</del></p>
                    </>
                ) : (
                    <>
                        <p className="truncate text-lg font-bold leading-tight text-primary sm:text-xl">{retail}</p>
                        {full != null && <del className="text-xs text-muted-foreground">{formatTHB(full)}</del>}
                    </>
                )}
                {dealEndsAt && !soldOut && <DealTimer endsAt={dealEndsAt} />}
            </div>
            <span className="mt-1.5 flex min-h-11 items-center justify-center rounded-xl bg-primary px-1 text-[15px] font-semibold text-primary-foreground transition-colors group-hover:bg-primary/90">
                {soldOut || low === null ? "ดูรายละเอียด" : "ซื้อสินค้านี้"}
            </span>
            <span className="mt-1 flex min-h-4 items-center justify-center gap-1 text-center text-xs text-muted-foreground">
                {soldOut ? "สินค้าหมด" : showStock && stock != null ? (
                    <>
                        <Package className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>เหลือ<span className="hidden sm:inline">ทั้งหมด</span> {stock.toLocaleString("th-TH")} ชิ้น</span>
                    </>
                ) : product.category?.name}
            </span>
        </div>
    );
}

/**
 * ตารางการ์ดขายมาตรฐาน ใช้ทุกหน้าที่แสดงรายการสินค้า (สินค้าทั้งหมด โปรโมชั่น ช่องทาง สินค้าแนะนำ หน้าแรกแบบ sections)
 * เป็น server component: ดึงราคาตัวแทนเฉพาะคนที่เป็นตัวแทน ← lib/agent-prices.ts
 */
export async function ProductGrid({ products, priorityCount = 0, showCategory = false }: { products: ProductListItem[]; priorityCount?: number; showCategory?: boolean }) {
    const agent = await getAgentPrices(products.map((p) => p.id));
    return (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {products.map((p, i) => (
                <li key={p.id}>
                    {showCategory && p.category?.name && <p className="mb-1 truncate px-1 text-xs font-medium text-muted-foreground">{p.category.name}</p>}
                    <ProductCard product={p} priority={i < priorityCount} presentation="purchase" agentPrice={agent[p.id] ?? null} />
                </li>
            ))}
        </ul>
    );
}
