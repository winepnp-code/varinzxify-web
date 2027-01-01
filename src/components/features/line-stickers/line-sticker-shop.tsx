"use client";

import { Link2, Mail, Sticker, Wallet, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";

import { celebrate } from "@/components/effects/celebrate";
import { buyLineSticker, loadLineStickerDetails } from "@/app/actions/line-stickers";
import { AutoRefresh } from "@/components/features/game-topup/auto-refresh";
import { PayMethodPicker, usePayMethod } from "@/components/features/scan-pay/pay-method";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm } from "@/components/ui/overlay";
import type { lineStickerApi } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";
import { LINE_GIFT_MESSAGE_LIMIT, validLineGiftMessage } from "@/lib/validators/line-recipient";

import { LinePreviewGallery } from "./line-preview-gallery";
import { priceLabels } from "./line-gift-price";
import { LineRecipientFields, type VerifiedRecipient } from "./line-recipient-fields";
import { LineRowReveal } from "./line-row-reveal";
import { LineStickerRecommendations } from "./line-sticker-recommendations";

type Product = Awaited<ReturnType<typeof lineStickerApi.catalog>>["products"][number];
type GiftCheckout = Pick<Product, "product_code" | "name"> & { returnPath: string; kind: "theme" | "emoji" | "melody" };
type Details = Awaited<ReturnType<typeof loadLineStickerDetails>>;
type CheckoutStatus = Awaited<ReturnType<typeof lineStickerApi.catalog>>["checkout_status"];
const GROUPS = { all: "ทั้งหมด", bestseller: "ขายดี", new: "มาใหม่", animated: "ดุ๊กดิ๊ก", sound: "มีเสียง" } as const;
type Group = keyof typeof GROUPS;
type Sort = "recommended" | "name" | "coins-asc" | "price-asc";

const checkoutNotices: Record<Exclude<CheckoutStatus, "open" | "recipient_verification_unavailable">, string> = {
    orders_paused: "ร้านงดรับออเดอร์ชั่วคราว ยังดูสินค้าและราคาที่มีได้",
    wallet_disabled: "กระเป๋าเงินของร้านปิดใช้งานชั่วคราว",
    provider_unavailable: "ร้านยังไม่พร้อมเชื่อมต่อระบบขายของขวัญ LINE",
};

function Cover({ image, animation }: { image: string | null; animation?: string | null }) {
    const [animationFailed, setAnimationFailed] = useState(false);
    const [failed, setFailed] = useState(false);
    const animated = Boolean(animation && animation !== image && !animationFailed);
    const source = animated ? animation : image;
    if (!source || failed) return <Sticker className="size-9 text-primary" aria-hidden="true" />;
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={source} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => animated ? setAnimationFailed(true) : setFailed(true)} className="size-full object-contain p-2" />
    );
}

const DETAILS_ERROR: Details = {
    quote: { ok: false, code: "quote_failed", message: "ตรวจราคาไม่สำเร็จ กรุณาลองอีกครั้ง" },
    canRetryQuote: true,
    preview: { ok: false, code: "preview_failed", message: "โหลดตัวอย่างสติกเกอร์ไม่สำเร็จ" },
    balance: null,
};

export function LineStickerShop({ products, signedIn, reseller, query, canManage, gift, checkoutStatus }: {
    products: Product[]; signedIn: boolean; reseller: boolean; query: string; canManage: boolean;
    gift?: GiftCheckout; checkoutStatus?: CheckoutStatus;
}) {
    const router = useRouter();
    const checkout = useRef<HTMLElement>(null);
    const revealSelection = useRef(false);
    const submitting = useRef(false);
    const requests = useRef(new Map<string, string>());
    const [selectedCode, setSelectedCode] = useState(gift?.product_code ?? (products.length === 1 ? products[0]!.product_code : null));
    const [verified, setVerified] = useState<VerifiedRecipient | null>(null);
    const [friendLink, setFriendLink] = useState<string | null>(null);
    const [giftMessage, setGiftMessage] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [pending, start] = useTransition();
    const [revision, setRevision] = useState(0);
    const [received, setReceived] = useState<{ code: string; revision: number; details: Details } | null>(null);
    const [group, setGroup] = useState<Group>("all");
    const [sort, setSort] = useState<Sort>("recommended");

    const selectedSticker = products.find(product => product.product_code === selectedCode);
    const selected = gift ?? selectedSticker;
    const withStickerImages = !gift;
    const loaded = received?.code === selectedCode ? received : null;
    const details = loaded?.revision === revision ? loaded.details : null;
    const lastQuote = loaded?.details.quote;
    const quote = details?.quote;
    const price = quote?.ok ? quote.data.price_satang : null;
    const checkoutClosed = lastQuote?.ok === false && ["orders_paused", "feature_disabled"].includes(lastQuote.code);
    const catalogPrice = selectedSticker?.price_satang ?? null;
    const displayedPrice = lastQuote ? (lastQuote.ok ? lastQuote.data.price_satang : checkoutClosed ? catalogPrice : null) : catalogPrice;
    const coins = lastQuote?.ok ? lastQuote.data.coins : selectedSticker?.coins;
    const preview = loaded?.details.preview;
    const images = preview?.ok ? preview.data.images : [];
    const balance = details?.balance ?? null;
    const pay = usePayMethod({ total: price, balance: signedIn ? balance : null });
    const insufficient = pay.short && pay.method === "wallet";
    const capabilities = lastQuote?.ok ? lastQuote.data.recipient_check : undefined;
    const atDelivery = capabilities?.mode === "friend_link_at_delivery";
    const recipient = atDelivery ? friendLink : verified?.display_name;
    const recipientReady = Boolean(recipient && capabilities?.available && (atDelivery ? capabilities.mode === "friend_link_at_delivery" : capabilities.mode === "verified"));
    const message = giftMessage.trim();
    const messageInvalid = !validLineGiftMessage(message);

    let visible = group === "all" ? products : products.filter(product => product.groups.includes(group));
    if (sort === "name") visible = visible.toSorted((a, b) => a.name.localeCompare(b.name, "th"));
    if (sort === "coins-asc") visible = visible.toSorted((a, b) => (a.coins ?? Infinity) - (b.coins ?? Infinity));
    const cardPrice = (product: Product) => product.product_code === selectedCode ? displayedPrice : product.price_satang ?? null;
    const unpricedLabel = (product: Product) => {
        if (product.product_code === selectedCode) {
            if (!quote) return "กำลังตรวจราคา…";
            if (!quote.ok && !checkoutClosed) return quote.message;
        }
        return product.price_status && product.price_status !== "priced" ? priceLabels[product.price_status] : priceLabels.verify_on_select;
    };
    if (sort === "price-asc") visible = visible.toSorted((a, b) => (cardPrice(a) ?? Infinity) - (cardPrice(b) ?? Infinity));

    useEffect(() => {
        if (!selectedCode) return;
        let current = true;
        void loadLineStickerDetails(selectedCode, withStickerImages).then(
            result => { if (current) setReceived({ code: selectedCode, revision, details: result }); },
            () => { if (current) setReceived({ code: selectedCode, revision, details: DETAILS_ERROR }); },
        );
        return () => { current = false; };
    }, [selectedCode, revision, withStickerImages]);

    useEffect(() => {
        if (!selectedCode || !revealSelection.current) return;
        revealSelection.current = false;
        checkout.current?.focus({ preventScroll: true });
        checkout.current?.scrollIntoView();
    }, [selectedCode]);

    useEffect(() => {
        if (!verified) return;
        const timer = window.setTimeout(() => {
            setVerified(null);
            setPaymentError("การยืนยันผู้รับหมดอายุ กรุณาตรวจสอบชื่อผู้รับอีกครั้ง");
        }, Math.max(0, Date.parse(verified.expires_at) - Date.now()));
        return () => window.clearTimeout(timer);
    }, [verified]);

    const selectProduct = (code: string) => {
        if (code === selectedCode) {
            checkout.current?.focus({ preventScroll: true });
            checkout.current?.scrollIntoView();
            return;
        }
        revealSelection.current = true;
        setVerified(null);
        setFriendLink(null);
        setGiftMessage("");
        setPaymentError("");
        setRevision(version => version + 1);
        setSelectedCode(code);
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selected || price === null || insufficient || submitting.current || !recipientReady || messageInvalid) return;

        submitting.current = true;
        setPaymentError("");
        start(async () => {
            try {
                if (!await confirm({
                    title: "ยืนยันชำระเงิน",
                    description: ["ส่ง", selected.name, "ให้", recipient, "และชำระ", formatTHB(price), pay.method === "scan" ? "ด้วยการสแกนพร้อมเพย์" : "จากกระเป๋าเงิน",
                        atDelivery ? "ระบบจะตรวจผู้รับตอนส่ง" : ""].filter(Boolean).join(" "),
                    confirmText: "ชำระ " + formatTHB(price),
                })) return;

                if (pay.method === "scan") {
                    const problem = await pay.scan("line", {
                        product_code: selected.product_code,
                        ...(atDelivery ? { recipient_link: friendLink } : { recipient_token: verified?.recipient_token }),
                        ...(message ? { present_message: message } : {}),
                        price_satang: price,
                    });
                    if (problem) { setPaymentError(problem); setRevision(version => version + 1); }
                    return;
                }

                const key = JSON.stringify([selected.product_code, atDelivery ? friendLink : verified?.source, price, message]);
                const id = requests.current.get(key) ?? crypto.randomUUID();
                requests.current.set(key, id);
                const form = new FormData();
                form.set("product_code", selected.product_code);
                if (atDelivery && friendLink) form.set("recipient_link", friendLink);
                else if (verified) form.set("recipient_token", verified.recipient_token);
                if (message) form.set("present_message", message);
                form.set("price_satang", String(price));
                form.set("request_id", id);
                const result = await buyLineSticker(form);
                if (result.ok) {
                    celebrate("purchase", result.data.order_id);
                    router.push("/line-stickers/orders/" + result.data.order_id);
                    return;
                }
                setPaymentError(result.message);
                if (result.code === "line_recipient_check_required") setVerified(null);
                if (["line_sticker_price_changed", "line_sticker_unavailable", "insufficient_balance"].includes(result.code)) {
                    setRevision(version => version + 1);
                }
            } catch {
                setPaymentError("ยืนยันผลการชำระเงินไม่ได้ กรุณาลองชำระรายการเดิมอีกครั้ง");
            } finally {
                submitting.current = false;
            }
        });
    };

    const checkoutForm = selected && (
        <form className={gift ? "min-w-0 space-y-4" : "min-w-0 space-y-4 lg:col-start-2 lg:row-start-1 lg:row-span-2"} onSubmit={submit}>
            {capabilities && <LineRecipientFields key={`${selected.product_code}:${capabilities.mode}`} productCode={selected.product_code} capabilities={capabilities}
                signedIn={signedIn} disabled={pending} verified={verified} onVerified={(result) => {
                    setVerified(result);
                    setPaymentError("");
                }} onFriendLink={atDelivery ? (link) => { setFriendLink(link); setPaymentError(""); } : undefined} />}
            <div className="space-y-2 rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2 text-sm">
                    <label htmlFor="line-gift-message" className="flex min-w-0 items-start gap-2 font-medium">
                        <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />ข้อความบนการ์ดของขวัญ (ไม่บังคับ)
                    </label>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{Array.from(message).length}/{LINE_GIFT_MESSAGE_LIMIT}</span>
                </div>
                <Input id="line-gift-message" value={giftMessage} onChange={(event) => setGiftMessage(event.target.value)}
                    maxLength={LINE_GIFT_MESSAGE_LIMIT * 2} disabled={pending} aria-invalid={messageInvalid}
                    aria-describedby="line-gift-message-hint" placeholder="เช่น สุขสันต์วันเกิดนะ" />
                <p id="line-gift-message-hint" className={messageInvalid ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                    {messageInvalid ? "กรอกไม่เกิน 120 ตัวอักษรและลบลิงก์หรือชื่อโดเมนออก" : "ข้อความจะแสดงบนการ์ดใน LINE กรุณาเว้นลิงก์และชื่อโดเมน"}
                </p>
            </div>
            <div className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
                <h3 className="font-semibold">สรุปยอดชำระ</h3>
                {checkoutStatus==="open" && quote?.ok && verified && <p role="status" className="rounded-xl bg-emerald-500/10 px-3 py-2 text-sm">พร้อมส่งอัตโนมัติให้ {verified.display_name ?? "ผู้รับที่ตรวจแล้ว"} หลังชำระเงิน ติดตามสถานะได้ในคำสั่งซื้อ</p>}
                {!quote && <p role="status" className="text-sm text-muted-foreground">กำลังตรวจราคา…</p>}
                {quote?.ok === false && (
                    <div className="space-y-2">
                        <p role="status" className="text-sm text-muted-foreground">{quote.message}</p>
                        {details?.canRetryQuote && <Button type="button" size="sm" variant="outline" onClick={() => setRevision(version => version + 1)}>ลองตรวจราคาอีกครั้ง</Button>}
                        {canManage && <Link href={"/admin/line-stickers?product=" + selected.product_code} className="block text-sm text-primary hover:underline">จัดการสินค้านี้ในหลังบ้าน</Link>}
                    </div>
                )}
                {paymentError && <p role="alert" className="text-sm text-destructive">{paymentError}</p>}
                {price !== null && (
                    <>
                        {signedIn && (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                                <span className="inline-flex items-center gap-2"><Wallet className="size-4" aria-hidden="true" />เงินในกระเป๋า</span>
                                <span className="font-medium tabular-nums text-foreground">{balance === null ? "โหลดไม่สำเร็จ" : formatTHB(balance)}</span>
                            </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary/8 px-3 py-2">
                            <span className="font-medium">ยอดชำระสุทธิ{reseller && <span className="ml-2 text-xs text-primary">ราคาตัวแทน</span>}</span>
                            <strong className="text-2xl tabular-nums text-primary">{formatTHB(price)}</strong>
                        </div>
                        {signedIn ? (
                            <>
                                <PayMethodPicker pay={pay} disabled={pending} />
                                {insufficient && <p role="status" className="text-sm text-destructive">ยอดเงินไม่พอ กรุณาเติมเงินก่อนชำระ</p>}
                                <Button className="w-full" type="submit" loading={pending} disabled={insufficient || !recipientReady || messageInvalid}>
                                    {pay.method === "scan" ? "สร้าง QR สแกนจ่าย" : "ชำระจากกระเป๋า"} {formatTHB(price)}
                                </Button>
                                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                    <Link href="/account/wallet/topup" className="text-primary hover:underline">เติมเงินเข้ากระเป๋า</Link>
                                    <Button type="button" size="sm" variant="ghost" disabled={pending}
                                        onClick={() => { setPaymentError(""); setRevision(version => version + 1); }}>อัปเดตยอดเงิน</Button>
                                </div>
                            </>
                        ) : (
                            <Link href={"/login?next=" + encodeURIComponent(gift?.returnPath ?? "/line-stickers?q=" + selected.product_code)}
                                className={buttonVariants({ className: "w-full" })}>เข้าสู่ระบบเพื่อซื้อ</Link>
                        )}
                    </>
                )}
            </div>
        </form>
    );

    if (gift) return checkoutForm;

    if (!products.length) return (
        <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            <AutoRefresh seconds={60} />
            {query ? "ยังไม่พบสติกเกอร์พร้อมราคาสำหรับคำค้นหาหรือลิงก์นี้" : "กำลังตรวจราคาสติ๊กเกอร์ กรุณาลองใหม่อีกสักครู่"}
        </p>
    );

    return (
        <div className="space-y-6">
            {!selectedSticker && <AutoRefresh seconds={60} />}
            {checkoutStatus && checkoutStatus !== "open" && checkoutStatus !== "recipient_verification_unavailable" && (
                <p role="status" className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">{checkoutNotices[checkoutStatus]}</p>
            )}
            {selectedSticker && (
                <section id="line-sticker-checkout" ref={checkout} tabIndex={-1} aria-labelledby="line-sticker-title"
                    className="scroll-mt-24 rounded-3xl border border-border bg-muted/40 p-3 outline-none sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                        <h2 className="px-1 text-sm font-semibold text-muted-foreground">รายละเอียดสติกเกอร์</h2>
                        <Button type="button" variant="ghost" size="icon" aria-label="ปิดรายละเอียดสติกเกอร์" disabled={pending}
                            onClick={() => {
                                setSelectedCode(null);
                                setVerified(null);
                                setFriendLink(null);
                                setGiftMessage("");
                                requestAnimationFrame(() => document.getElementById("line-pack-" + selectedSticker.product_code)?.focus());
                            }}>
                            <X aria-hidden="true" />
                        </Button>
                    </div>
                    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
                        <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-4 sm:gap-4 sm:p-5">
                            <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted sm:size-24">
                                <Cover key={selectedSticker.product_code} image={selectedSticker.image_url} animation={selectedSticker.animation_url} />
                            </div>
                            <div className="min-w-0 space-y-1">
                                <h3 id="line-sticker-title" className="break-words text-lg font-semibold sm:text-xl">{selectedSticker.name}</h3>
                                {(coins != null || selectedSticker.author) && <p className="break-words text-sm text-muted-foreground">
                                    {[selectedSticker.author, coins == null ? null : coins + " เหรียญ"].filter(Boolean).join(" · ")}
                                </p>}
                                {displayedPrice !== null && <p className="text-2xl font-semibold tabular-nums text-primary">{formatTHB(displayedPrice)}</p>}
                            </div>
                        </div>
                        {checkoutForm}
                        <div className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:col-start-1 lg:row-start-2">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h3 className="font-semibold">ตัวอย่างสติกเกอร์{images.length > 0 && " (" + images.length + " ภาพ)"}</h3>
                                <a href={"https://store.line.me/stickershop/product/" + selectedSticker.product_code + "/th"} target="_blank" rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                                    <Link2 className="size-4" aria-hidden="true" />ดูบน LINE Store
                                </a>
                            </div>
                            {images.length ? <LinePreviewGallery key={selectedSticker.product_code} images={images} theme={false}
                                fallbackImages={preview?.ok ? preview.data.fallback_images : undefined} /> : (
                                <p role="status" className="text-sm text-muted-foreground">
                                    {preview ? "ดูตัวอย่างเพิ่มเติมได้ที่ LINE Store" : "กำลังโหลดภาพตัวอย่าง…"}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="mt-4 empty:hidden"><LineStickerRecommendations productCode={selectedSticker.product_code} /></div>
                </section>
            )}
            {/* เปิดรายละเอียดอยู่ = ซ่อนรายการทั้งหมด ให้ดูสติกเกอร์แนะนำด้านบนแทน · กด X ปิดรายละเอียดแล้วรายการกลับมา */}
            {!selectedSticker && <section aria-label="รายการสติกเกอร์" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div role="group" aria-label="หมวดสติกเกอร์" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
                        {(Object.keys(GROUPS) as Group[]).filter(key => key === "all" || products.some(product => product.groups.includes(key))).map(key => (
                            <Button key={key} type="button" size="sm" variant={group === key ? "default" : "ghost"}
                                aria-pressed={group === key} onClick={() => setGroup(key)}>{GROUPS[key]}</Button>
                        ))}
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                        เรียงตาม
                        <select value={sort} onChange={event => setSort(event.target.value as Sort)} className="min-h-10 rounded-xl border border-border bg-card px-2">
                            <option value="recommended">ลำดับจาก LINE STORE</option>
                            <option value="price-asc">ราคาต่ำไปสูง</option>
                            <option value="name">ชื่อสินค้า</option>
                            <option value="coins-asc">เหรียญน้อยไปมาก</option>
                        </select>
                    </label>
                </div>
                {/* แสดงทีละแถว เปลี่ยนหมวด/การเรียง = เริ่มแถวแรกใหม่ (key) → line-row-reveal.tsx */}
                <LineRowReveal key={group + ":" + sort} className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
                    items={visible.map(product => {
                        const currentPrice = cardPrice(product);
                        const currentCoins = selectedCode === product.product_code ? coins : product.coins;
                        return (
                            <button key={product.product_code} id={"line-pack-" + product.product_code} type="button"
                                aria-pressed={selectedCode === product.product_code} disabled={pending}
                                onClick={() => selectProduct(product.product_code)}
                                className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-card p-3 text-left transition hover:border-primary focus-visible:outline-2 focus-visible:outline-ring aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary">
                                <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-xl bg-muted">
                                    <Cover key={product.image_url} image={product.image_url} animation={product.animation_url} />
                                </div>
                                <span className="mt-2 block break-words text-sm font-semibold">{product.name}</span>
                                {product.author && <span className="block w-full truncate text-xs text-muted-foreground">{product.author}</span>}
                                <span className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-3">
                                    {currentPrice === null ? (
                                        <span className="break-words text-xs font-medium text-muted-foreground">{unpricedLabel(product)}</span>
                                    ) : (
                                        <span className="font-semibold tabular-nums text-primary">{formatTHB(currentPrice)}</span>
                                    )}
                                    {currentCoins != null && <span className="text-xs text-muted-foreground">{currentCoins} เหรียญ</span>}
                                </span>
                            </button>
                        );
                    })} />
            </section>}
        </div>
    );
}
