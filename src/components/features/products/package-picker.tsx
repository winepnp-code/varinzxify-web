"use client";

import { Check, Flame, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { addToCart } from "@/app/actions/shop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { toast } from "@/components/ui/overlay";

import PremiumBuy, { type PremiumInfo } from "./premium-buy";
import { cn } from "@/lib/utils";
import { formatTHB, playerUidSchema } from "@/lib/validators";

interface VariantOption {
    id: string;
    name: string;
    account_type: string | null;
    duration_days: number | null;
    devices: string[];
    warranty: string | null;
    sale_price_satang: number;
    original_price_satang: number | null;
    available: number | null;
    sale_type: "instant" | "preorder" | "made_to_order";
    lead_days_min: number | null;
    lead_days_max: number | null;
    delivery_mode?: "inventory" | "manual" | "provider";
    delivery_login_required?: boolean;
    provider_available?: boolean;
    provider_requires_server?: boolean;
    /** ป้ายของค้างสต๊อกที่ระบบดันขาย (ข้อความจากแอดมิน) / null = ไม่ใช่ */
    clearance_badge?: string | null;
}

/** "1–3 วัน" / "7 วัน" */
export function leadDays(min: number | null, max: number | null) {
    if (min != null && max != null && min !== max) return `${min}–${max} วัน`;
    const d = max ?? min;
    return d != null ? `${d} วัน` : null;
}
/** พรีออเดอร์/สั่งทำ สั่งได้แม้ของหมด */
const orderable = (v: VariantOption) =>
    v.provider_available !== false && (v.sale_type !== "instant" || v.available === null || v.available > 0);

/** ลดกี่ % (ปัดลง ไม่โฆษณาเกินจริง) · null = ไม่มีราคาเดิมที่สูงกว่า */
const discountPercent = (sale: number, original: number | null) =>
    original !== null && original > sale ? Math.floor(((original - sale) / original) * 100) : null;

export default function PackagePicker({
    variants,
    requiresUid,
    productSlug,
    showStock,
    premium = [],
    balance = null,
    loggedIn = false,
}: {
    variants: VariantOption[];
    requiresUid: boolean;
    productSlug: string;
    showStock: boolean;
    /** แพ็กเกจแบบพรีเมียม (ซื้อทันทีด้วยยอดเงิน ไม่ผ่านตะกร้า) ← API /premium/products/:id */
    premium?: PremiumInfo[];
    balance?: number | null;
    loggedIn?: boolean;
}) {
    const router = useRouter();
    const uidId = useId();
    const firstAvailable = variants.find(orderable);
    const [selected, setSelected] = useState(firstAvailable?.id ?? null);
    const [uid, setUid] = useState("");
    const [server, setServer] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [added, setAdded] = useState(false);
    const [pending, start] = useTransition();
    const chosen = variants.find((v) => v.id === selected);
    const needsUid = requiresUid || chosen?.delivery_mode === "provider";
    const premiumInfo = premium.find((p) => p.variant_id === chosen?.id);

    function submit(goCheckout: boolean) {
        setError(null);
        if (!chosen) return setError("กรุณาเลือกแพ็กเกจ");
        if (needsUid) {
            const r = playerUidSchema.safeParse(uid);
            if (!r.success) return setError(r.error.issues[0]?.message ?? "UID ไม่ถูกต้อง");
        }
        if (chosen.provider_requires_server && !server.trim()) return setError("กรุณากรอกเซิร์ฟเวอร์ผู้เล่น");
        start(async () => {
            const res = await addToCart({
                variant_id: chosen.id,
                ...(needsUid ? { player_uid: uid.trim() } : {}),
                ...(chosen.provider_requires_server ? { player_server: server.trim() } : {}),
            });
            // ใส่ตะกร้าไม่สำเร็จ (ของหมด/โหมดตัวอย่าง ฯลฯ) → toast
            if (!res.ok)
                return void toast.error(
                    res.message,
                    chosen.delivery_login_required && res.code === "unauthorized"
                        ? {
                              action: {
                                  label: "เข้าสู่ระบบ",
                                  onClick: () =>
                                      router.push(`/login?next=${encodeURIComponent(`/products/${productSlug}`)}`),
                              },
                          }
                        : undefined,
                );
            if (goCheckout) router.push("/checkout");
            else {
                setAdded(true);
                setTimeout(() => setAdded(false), 2000);
                // มีปุ่มลัดไปตะกร้าใน toast
                toast.success("ใส่ตะกร้าแล้ว", {
                    description: chosen.name,
                    action: { label: "ไปที่ตะกร้า", onClick: () => router.push("/cart") },
                });
            }
        });
    }

    return (
        <div className="flex flex-col gap-4">
            <fieldset>
                <legend className="mb-3 font-display text-lg font-medium">เลือกแพ็กเกจ</legend>
                {/* ช่องกว้างอย่างน้อย 13.5rem: ที่แคบ (มือถือ/คอลัมน์ข้างของหน้าฟอนต์) เหลือแถวละใบเอง */}
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13.5rem),1fr))] gap-3">
                    {variants.map((v) => {
                        const soldOut = !orderable(v);
                        const lead = leadDays(v.lead_days_min, v.lead_days_max);
                        const active = v.id === selected;
                        const off = discountPercent(v.sale_price_satang, v.original_price_satang);
                        const stockShown =
                            showStock &&
                            v.provider_available !== false &&
                            v.available !== null &&
                            v.sale_type !== "made_to_order" &&
                            !(v.sale_type === "preorder" && v.available <= 0);
                        const lowStock = stockShown && !soldOut && v.available! <= 3;
                        const stock = !stockShown ? null : soldOut ? (
                            "สินค้าหมด"
                        ) : lowStock ? (
                            <>
                                <Flame className="size-4" aria-hidden="true" /> ใกล้หมด เหลือ {v.available} ชิ้น
                            </>
                        ) : (
                            `เหลือ ${v.available} ชิ้น`
                        );
                        return (
                            <label
                                key={v.id}
                                className={cn(
                                    "relative flex cursor-pointer flex-col gap-2 overflow-hidden rounded-xl border p-4 transition-[color,background-color,border-color,box-shadow] has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                                    active
                                        ? "border-primary bg-secondary/60 shadow-lg shadow-primary/15 ring-1 ring-primary"
                                        : "border-border bg-card hover:border-primary/50",
                                    soldOut && "cursor-not-allowed opacity-50",
                                )}
                            >
                                <input
                                    type="radio"
                                    name="variant"
                                    value={v.id}
                                    checked={active}
                                    disabled={soldOut}
                                    onChange={() => setSelected(v.id)}
                                    className="sr-only"
                                />
                                <span className="flex items-start justify-between gap-2">
                                    <span className="min-w-0 break-words font-display text-lg font-medium leading-snug">
                                        {v.name}
                                    </span>
                                    {/* วงกลมบอกว่าเลือกใบไหนอยู่ */}
                                    <span
                                        className={cn(
                                            "grid size-6 shrink-0 place-items-center rounded-full border-2",
                                            active ? "border-primary bg-primary text-primary-foreground" : "border-input",
                                        )}
                                        aria-hidden="true"
                                    >
                                        {active && <Check className="size-4" strokeWidth={3} />}
                                    </span>
                                </span>
                                {v.account_type && (
                                    <span className="text-sm text-muted-foreground">{v.account_type}</span>
                                )}
                                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <b className="font-display text-3xl font-semibold leading-none tabular-nums text-primary">
                                        {formatTHB(v.sale_price_satang)}
                                    </b>
                                    {off !== null && (
                                        <span className="text-base text-muted-foreground line-through">
                                            {formatTHB(v.original_price_satang!)}
                                        </span>
                                    )}
                                    {off !== null && off > 0 && (
                                        <span className="rounded-full bg-pastel-mint px-2 py-0.5 text-sm font-medium text-success">
                                            ลด {off}%
                                        </span>
                                    )}
                                </span>
                                {v.sale_type === "preorder" && (
                                    <span className="w-fit rounded-full bg-pastel-lavender px-3 py-1 text-sm font-medium text-accent-foreground">
                                        พรีออเดอร์{lead ? ` · ได้รับภายใน ${lead}` : ""}
                                    </span>
                                )}
                                {v.sale_type === "made_to_order" && (
                                    <span className="w-fit rounded-full bg-pastel-sky px-3 py-1 text-sm font-medium text-secondary-foreground">
                                        สั่งทำ{lead ? ` · พร้อมส่งใน ${lead}` : ""}
                                    </span>
                                )}
                                {v.provider_available === false && (
                                    <span className="text-sm text-muted-foreground">ช่องทางเติมเกมยังไม่เปิด</span>
                                )}
                                {v.clearance_badge ? (
                                    // แถบเต็มความกว้างติดขอบล่างการ์ด (ไม่ทำทรงปุ่ม จะได้ไม่สับสนกับปุ่มซื้อ)
                                    <span className="-mx-4 -mb-4 mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 bg-primary px-4 py-2.5 text-primary-foreground">
                                        <span className="inline-flex items-center gap-1.5 text-base font-semibold leading-tight">
                                            <Zap className="size-5 shrink-0 fill-current" aria-hidden="true" />
                                            {v.clearance_badge}
                                        </span>
                                        {stock && (
                                            <span className="inline-flex items-center gap-1 text-sm">{stock}</span>
                                        )}
                                    </span>
                                ) : (
                                    stock && (
                                        <span
                                            className={cn(
                                                "mt-auto inline-flex items-center gap-1 text-sm",
                                                lowStock ? "font-medium text-warning" : "text-muted-foreground",
                                            )}
                                        >
                                            {stock}
                                        </span>
                                    )
                                )}
                            </label>
                        );
                    })}
                </div>
            </fieldset>

            {chosen && (chosen.devices.length > 0 || chosen.warranty || chosen.duration_days) && (
                <dl className="grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-4 text-sm">
                    {chosen.duration_days && (
                        <div>
                            <dt className="text-muted-foreground">ระยะเวลา</dt>
                            <dd>{chosen.duration_days} วัน</dd>
                        </div>
                    )}
                    {chosen.devices.length > 0 && (
                        <div>
                            <dt className="text-muted-foreground">อุปกรณ์</dt>
                            <dd>{chosen.devices.join(", ")}</dd>
                        </div>
                    )}
                    {chosen.warranty && (
                        <div>
                            <dt className="text-muted-foreground">รับประกัน</dt>
                            <dd>{chosen.warranty}</dd>
                        </div>
                    )}
                </dl>
            )}

            {premiumInfo && chosen ? (
                <PremiumBuy
                    key={premiumInfo.variant_id}
                    info={premiumInfo}
                    unitPrice={chosen.sale_price_satang}
                    balance={balance}
                    loggedIn={loggedIn}
                    productSlug={productSlug}
                />
            ) : (
                <>
                    {chosen?.delivery_login_required && (
                        <p className="text-sm text-muted-foreground">เข้าสู่ระบบก่อนสั่งซื้อเพื่อรับสินค้าในประวัติคำสั่งซื้อ</p>
                    )}
                    {chosen?.provider_requires_server && (
                        <label className="flex flex-col gap-1 text-sm">
                            เซิร์ฟเวอร์ผู้เล่น
                            <Input value={server} maxLength={60} onChange={(e) => setServer(e.target.value)} />
                        </label>
                    )}
                    {needsUid && (
                        <div className="flex flex-col gap-2">
                            <Label htmlFor={uidId}>UID ผู้เล่น</Label>
                            <Input
                                id={uidId}
                                value={uid}
                                onChange={(e) => setUid(e.target.value)}
                                inputMode="numeric"
                                autoComplete="off"
                                placeholder="เช่น 123456789"
                                aria-invalid={Boolean(error)}
                            />
                        </div>
                    )}

                    <FieldError>{error}</FieldError>

                    <div data-purchase-actions className="sticky bottom-24 z-10 flex gap-2 rounded-full bg-background/90 p-1 backdrop-blur lg:static lg:bg-transparent lg:p-0">
                        <Button
                            variant="soft"
                            size="lg"
                            className="flex-1"
                            disabled={pending || !chosen}
                            onClick={() => submit(false)}
                        >
                            {added ? (
                                <>
                                    <Check aria-hidden="true" />
                                    เพิ่มแล้ว
                                </>
                            ) : (
                                "ใส่ตะกร้า"
                            )}
                        </Button>
                        <Button
                            size="lg"
                            className="flex-1"
                            loading={pending}
                            disabled={!chosen}
                            onClick={() => submit(true)}
                        >
                            {chosen?.sale_type === "preorder" && (chosen.available ?? 1) <= 0
                                ? "สั่งพรีออเดอร์"
                                : chosen?.sale_type === "made_to_order"
                                  ? "สั่งทำเลย"
                                  : "ซื้อเลย"}
                        </Button>
                    </div>
                    {chosen && chosen.sale_type !== "instant" && (
                        <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
                            {chosen.sale_type === "preorder"
                                ? "สินค้าพรีออเดอร์: ชำระเงินเพื่อจองคิว ระบบส่งให้อัตโนมัติตามลำดับเมื่อของเข้า ดูสถานะได้ที่หน้าคำสั่งซื้อ"
                                : "สินค้าสั่งทำ: ร้านเริ่มทำหลังชำระเงิน และส่งมอบผ่านหน้าคำสั่งซื้อเมื่อเสร็จ"}
                        </p>
                    )}
                </>
            )}
            {!firstAvailable && <p className="text-sm text-muted-foreground">ยังไม่มีแพ็กเกจพร้อมสั่งซื้อ</p>}
        </div>
    );
}
