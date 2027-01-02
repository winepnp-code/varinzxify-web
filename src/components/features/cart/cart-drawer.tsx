"use client";

import { Banknote, Search, ShoppingCart, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { clearCart } from "@/app/actions/shop";
import { confirm, Sheet, SheetClose, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { formatTHB } from "@/lib/validators/money";

import CartLines, { type Line } from "./cart-lines";

/* ตะกร้าแบบลิ้นชัก (กดไอคอนตะกร้าบนหัวเว็บ/เมนูล่างมือถือ)
 * ข้อมูลมาจาก app/(main)/layout.tsx (shopApi.cart) → แสดงรายการด้วย cart-lines.tsx
 * ปุ่มล้างตะกร้า → clearCart() ใน app/actions/shop.ts · ชำระเงินไปหน้า /checkout */
export interface CartDrawerData {
    count: number;
    subtotal: number;
    lines: Line[];
}

/** raised = ปุ่มกลมใหญ่ลอยกลางแถบล่างกระจกของร้านแน่น (layout/mobile-bottom-nav.tsx) */
export default function CartDrawer({ cart, mobile = false, raised = false }: {
    cart: CartDrawerData;
    mobile?: boolean;
    raised?: boolean;
}) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [clearing, startClear] = useTransition();
    const hasLines = cart.lines.length > 0;
    const hasUnavailable = cart.lines.some((line) => line.unavailable || line.stock_left != null);

    return (
        <Sheet
            open={open}
            onOpenChange={setOpen}
            className="!inset-y-3 !right-3 !h-auto !w-[min(calc(100vw-1.5rem),390px)] !rounded-[1.75rem] !bg-card shadow-2xl sm:!top-20"
            title={
                <span className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                        <ShoppingCart className="size-5" aria-hidden="true" />
                        ตะกร้า
                    </span>
                    <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-sm text-primary">{cart.count}</span>
                </span>
            }
            trigger={
                <button
                    type="button"
                    className={cn(
                        "relative flex items-center justify-center",
                        raised
                            ? "-mt-7 size-15 rounded-full bg-linear-to-br from-primary to-accent text-primary-foreground shadow-[0_8px_20px_color-mix(in_oklab,var(--primary)_40%,transparent)] ring-4 ring-card/80 active:scale-95"
                            : mobile
                              ? "min-h-14 w-full flex-col gap-0.5 text-[11px] text-muted-foreground hover:bg-muted"
                              : "size-11 rounded-2xl bg-primary/10 text-primary hover:bg-muted",
                    )}
                    aria-label={`ตะกร้าสินค้า ${cart.count} ชิ้น`}
                >
                    <ShoppingCart className={raised ? "size-6" : "size-5"} aria-hidden="true" />
                    {mobile && !raised && "ตะกร้า"}
                    {cart.count > 0 && (
                        <span
                            className={cn(
                                "absolute top-0.5 min-w-5 rounded-full bg-primary px-1 text-center text-[11px] text-primary-foreground",
                                raised ? "-right-0.5 bg-card text-primary ring-2 ring-primary/30" : mobile ? "right-[19%]" : "-right-1",
                            )}
                        >
                            {cart.count}
                        </span>
                    )}
                </button>
            }
            footer={
                <div className="flex flex-col gap-3">
                    <div className="flex justify-between text-sm text-muted-foreground">
                        <span>ยอดรวม</span>
                        <span>{formatTHB(cart.subtotal)}</span>
                    </div>
                    <div className="flex justify-between border-t border-dashed border-border pt-3 text-xl font-semibold">
                        <span>รวมทั้งสิ้น</span>
                        <span className="text-primary">{formatTHB(cart.subtotal)}</span>
                    </div>
                    {hasLines && (
                        <>
                            <SheetClose asChild>
                                <Link
                                    href={hasUnavailable ? "/cart" : "/checkout"}
                                    className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-3 font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
                                >
                                    <Banknote className="size-5" aria-hidden="true" /> {hasUnavailable ? "แก้ไขตะกร้า" : "ชำระเงิน"}
                                </Link>
                            </SheetClose>
                            <p className="text-xs text-muted-foreground">ใช้คูปองและรับส่วนลดสมาชิกที่หน้าชำระเงิน</p>
                            <button
                                type="button"
                                disabled={clearing}
                                className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border text-sm text-muted-foreground hover:bg-muted disabled:opacity-50"
                                onClick={async () => {
                                    // ถามยืนยันด้วยกล่องกลาง (ui/overlay confirm) ก่อนล้างทั้งตะกร้า
                                    if (
                                        !(await confirm({
                                            title: "ล้างตะกร้าทั้งหมด?",
                                            description: "สินค้าทุกชิ้นในตะกร้าจะถูกนำออก",
                                            danger: true,
                                        }))
                                    )
                                        return;
                                    startClear(async () => {
                                        toast.result(await clearCart(), "ล้างตะกร้าแล้ว");
                                    });
                                }}
                            >
                                <Trash2 className="size-4" aria-hidden="true" />
                                {clearing ? "กำลังล้างตะกร้า…" : "ล้างตะกร้า"}
                            </button>
                        </>
                    )}
                </div>
            }
        >
            <form
                className="sticky top-0 z-10 mb-3 flex gap-2 border-b border-border bg-card pb-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim();
                    setOpen(false);
                    router.push(query ? `/products?${new URLSearchParams({ q: query })}` : "/products");
                }}
            >
                <input
                    name="q"
                    type="search"
                    aria-label="ค้นหาสินค้า"
                    placeholder="ค้นหาสินค้าเพื่อเพิ่มลงตะกร้า"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm shadow-sm"
                />
                <button
                    type="submit"
                    className="flex items-center gap-1 rounded-xl bg-primary/10 px-2.5 text-sm text-primary hover:bg-primary/20"
                >
                    <Search className="size-4" aria-hidden="true" /> ค้นหา
                </button>
            </form>
            {hasLines ? (
                <CartLines lines={cart.lines} compact />
            ) : (
                <div className="grid justify-items-center gap-2 px-2 py-10 text-center text-muted-foreground">
                    <ShoppingCart className="size-8 text-primary/60" aria-hidden="true" />
                    <p>ตะกร้ายังว่าง</p>
                    <SheetClose asChild>
                        <Link href="/products" className="text-sm text-primary underline">
                            เลือกซื้อสินค้า
                        </Link>
                    </SheetClose>
                </div>
            )}
        </Sheet>
    );
}
