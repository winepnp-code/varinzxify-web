"use client";

import { ImageUp, Shirt, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators";

import { DiscordProfilePreview, DiscordThumb, type Outfit } from "./discord-art";
import { DiscordGiftBuy } from "./discord-gift-buy";
import { type DiscordKind, type DiscordProduct, KIND_LABELS } from "./kinds";

/**
 * รายการสินค้า + ห้องลองสวม · กดการ์ด = ใส่ของชิ้นนั้น (หมวดละ 1 ชิ้น จับคู่ข้ามหมวด/ข้ามหน้าได้)
 *   จอใหญ่: ห้องลองสวมอยู่ด้านขวา · มือถือ: เปิดเป็นแผงจากขอบล่าง
 */
export function DiscordGiftShop({ products, balance, loginHref }: { products: DiscordProduct[]; balance: number | null; loginHref: string }) {
    const [outfit, setOutfit] = useState<Outfit>({});
    const [avatar, setAvatar] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [open, setOpen] = useState(false);
    const worn = Object.values(outfit);

    // คืนหน่วยความจำของรูปเดิมเมื่อเปลี่ยนรูป/ออกจากหน้า
    useEffect(() => () => { if (avatar) URL.revokeObjectURL(avatar); }, [avatar]);

    const remove = (kind: DiscordKind) => setOutfit(({ [kind]: _removed, ...rest }) => rest);
    const tryOn = (product: DiscordProduct) => {
        setOutfit((current) => ({ ...current, [product.kind]: product }));
        if (!window.matchMedia("(min-width: 1024px)").matches) setOpen(true);
    };

    const studio = (
        <div className="space-y-4">
            <DiscordProfilePreview outfit={outfit} avatar={avatar} name={name} />
            <div className="flex gap-2">
                <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={32} aria-label="ชื่อที่แสดงในตัวอย่าง" placeholder="ชื่อของคุณ" className="h-10" />
                <label className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-10 cursor-pointer focus-within:ring-[3px] focus-within:ring-ring/60")}>
                    <ImageUp aria-hidden="true" />ใส่รูป
                    <input type="file" accept="image/*" className="sr-only" aria-label="เลือกรูปโปรไฟล์เพื่อลองสวม" onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) setAvatar(URL.createObjectURL(file));
                        event.target.value = "";
                    }} />
                </label>
            </div>
            <p className="text-xs text-muted-foreground">รูปที่ใส่ใช้แสดงตัวอย่างในเครื่องคุณเท่านั้น ตัวอย่างเป็นภาพจำลอง ของจริงบน Discord อาจต่างเล็กน้อย</p>
            {worn.length ? (
                <ul aria-label="ของที่กำลังลอง" className="divide-y divide-border">
                    {worn.map((item) => (
                        <li key={item.sku} className="flex flex-wrap items-center justify-between gap-2 py-2">
                            <span className="min-w-0 flex-1">
                                <span className="block text-xs text-muted-foreground">{KIND_LABELS[item.kind]}</span>
                                <span className="block break-words text-sm font-medium">{item.name}</span>
                                <span className="block text-sm font-semibold tabular-nums text-primary">{formatTHB(item.price_satang)}</span>
                            </span>
                            <DiscordGiftBuy key={item.sku} sku={item.sku} name={item.name} price={item.price_satang} balance={balance} loginHref={loginHref} />
                            <Button type="button" variant="ghost" size="icon" className="size-9" aria-label={`ถอด ${item.name}`} onClick={() => remove(item.kind)}>
                                <X aria-hidden="true" />
                            </Button>
                        </li>
                    ))}
                </ul>
            ) : <p className="text-sm text-muted-foreground">กดสินค้าที่ชอบเพื่อลองสวม ใส่คู่กันได้ทุกหมวด</p>}
        </div>
    );

    return (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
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
            <aside aria-label="ห้องลองสวม" className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl border border-border bg-card p-4 lg:block">
                <h2 className="mb-3 flex items-center gap-2 text-lg"><Shirt className="size-5 text-primary" aria-hidden="true" />ห้องลองสวม</h2>
                {studio}
            </aside>
            <Sheet side="bottom" open={open} onOpenChange={setOpen} title="ห้องลองสวม">{studio}</Sheet>
        </div>
    );
}
