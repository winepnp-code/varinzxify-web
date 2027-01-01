"use client";

import { Shirt } from "lucide-react";
import { useEffect, useState } from "react";

import { findDiscordGifts } from "@/app/actions/discord-gifts";
import { Button } from "@/components/ui/button";
import { formatTHB } from "@/lib/validators/money";

import { DiscordMemberRow, DiscordProfileCard, DiscordThumb, type Look, type Outfit } from "./discord-art";
import { DiscordGiftBuy } from "./discord-gift-buy";
import { DiscordSetSummary } from "./discord-set-summary";
import { DiscordStudio } from "./discord-studio";
import { type DiscordKind, type DiscordProduct, KIND_LABELS } from "./kinds";
import { useDiscordSet } from "./use-discord-set";

const EMPTY: Look = { outfit: {}, avatar: null, banner: null, name: "", message: "" };
const wear = (items: DiscordProduct[]): Outfit => Object.fromEntries(items.map((item) => [item.kind, item]));

/** คืนหน่วยความจำของรูปเดิมเมื่อเปลี่ยนรูป/ออกจากหน้า */
function useRevoke(url: string | null) {
    useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
}

/**
 * รายการสินค้า + ชุดที่กำลังลอง · กดการ์ด = ใส่ของชิ้นนั้น (หมวดละ 1 ชิ้น จับคู่ข้ามหมวด/ข้ามหน้าได้)
 *   จอใหญ่: เห็นตัวอย่างด้านขวา · มือถือ: เปิดห้องลองสวม (discord-studio.tsx) ทันที
 *   shared = ชุดจากลิงก์แชร์ ?try= (มี = เปิดห้องลองสวมให้เลย)
 */
export function DiscordGiftShop({ products, shared, balance, loginHref }: {
    products: DiscordProduct[]; shared: DiscordProduct[]; balance: number | null; loginHref: string;
}) {
    const [look, setLook] = useState<Look>({ ...EMPTY, outfit: wear(shared) });
    const [open, setOpen] = useState(shared.length > 0);
    const { outfit } = look;
    useRevoke(look.avatar);
    useRevoke(look.banner);

    // ราคาเปลี่ยนระหว่างเลือก → โหลดราคาล่าสุดของชิ้นที่ใส่อยู่ (ชิ้นที่เลิกขายจะหลุดออก)
    const set = useDiscordSet(async () => {
        const skus = Object.values(outfit).map((item) => item.sku).join(",");
        const result = await findDiscordGifts({ skus });
        if (result.ok) setLook((current) => ({ ...current, outfit: wear(result.data.products) }));
    });

    const change = (kind: DiscordKind, item: DiscordProduct | null) => {
        const old = outfit[kind];
        if (old && old.sku !== item?.sku) set.forget(old.sku);
        setLook((current) => {
            const { [kind]: _old, ...rest } = current.outfit;
            return { ...current, outfit: item ? { ...rest, [kind]: item } : rest };
        });
    };
    const tryOn = (product: DiscordProduct) => {
        change(product.kind, product);
        if (!window.matchMedia("(min-width: 1024px)").matches) setOpen(true);
    };
    const summary = <DiscordSetSummary outfit={outfit} set={set} balance={balance} onRemove={(item) => change(item.kind, null)} />;
    const openButton = (
        <Button type="button" variant="soft" className="w-full" onClick={() => setOpen(true)}><Shirt aria-hidden="true" />เปิดห้องลองสวม</Button>
    );

    return (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="lg:hidden">{openButton}</div>
            <ul aria-label="รายการของตกแต่ง Discord" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                    <li key={product.sku} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card p-3 has-[button[aria-pressed=true]]:border-primary">
                        <button type="button" aria-pressed={outfit[product.kind]?.sku === product.sku} onClick={() => tryOn(product)}
                            aria-label={`ลองสวม ${product.name}`} className="group block w-full rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
                            <span className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-xl bg-muted transition group-hover:bg-secondary">
                                <DiscordThumb key={product.image_url} kind={product.kind} image={product.image_url} />
                            </span>
                            <span className="mt-2 block text-xs text-muted-foreground">{KIND_LABELS[product.kind]}</span>
                            <span className="block break-words text-sm font-semibold">{product.name}</span>
                            {product.category && <span className="block truncate text-xs text-muted-foreground">{product.category}</span>}
                        </button>
                        <div className="mt-auto space-y-2">
                            <p className="flex flex-wrap items-baseline gap-x-2">
                                <strong className="text-lg tabular-nums text-primary">{formatTHB(product.price_satang)}</strong>
                                {product.normal_satang !== null && product.normal_satang > product.price_satang && (
                                    <span className="text-xs text-muted-foreground">ปลีก {formatTHB(product.normal_satang)}</span>
                                )}
                                {product.reference_satang !== null && product.reference_satang > product.price_satang && (
                                    <span className="text-xs text-muted-foreground">Discord <s>{formatTHB(product.reference_satang)}</s></span>
                                )}
                            </p>
                            <DiscordGiftBuy sku={product.sku} name={product.name} price={product.price_satang} balance={balance} loginHref={loginHref} />
                        </div>
                    </li>
                ))}
            </ul>
            <aside aria-label="ตัวอย่างชุดที่ลอง" className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] space-y-4 overflow-y-auto rounded-2xl border border-border bg-card p-4 lg:block">
                {openButton}
                <DiscordProfileCard look={look} />
                <DiscordMemberRow look={look} />
                {summary}
            </aside>
            <DiscordStudio open={open} onOpenChange={setOpen} look={look} onLook={(part) => setLook((current) => ({ ...current, ...part }))}
                onWear={change} onReset={() => { setLook(EMPTY); set.forget(); }} summary={summary} />
        </div>
    );
}
