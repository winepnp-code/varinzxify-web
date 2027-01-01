"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { scanPayStatus } from "@/app/actions/scan-pay";
import { celebrate } from "@/components/effects/celebrate";
import { useTopupQr } from "@/components/features/account/use-topup-qr";
import { QrExpiry } from "@/components/features/account/wallet-online-topup";
import { Button, buttonVariants } from "@/components/ui/button";
import { Loader } from "@/components/ui/loaders/loader";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState, SuccessState } from "@/components/ui/states";
import type { scanPayApi } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";

type Scan = Awaited<ReturnType<typeof scanPayApi.status>>;

/** หน้าติดตามผลของสินค้าแต่ละแบบ + หน้าเลือกซื้อใหม่ */
const PAGES: Record<Scan["kind"], { order: string; shop: string }> = {
    cart: { order: "/account/orders", shop: "/products" },
    premium: { order: "/account/orders", shop: "/products" },
    game: { order: "/games/orders", shop: "/games" },
    robux: { order: "/games/orders", shop: "/games/robux" },
    line: { order: "/line-stickers/orders", shop: "/line-stickers" },
    discord: { order: "/discord-gifts/orders", shop: "/discord-gifts" },
};

/**
 * หน้า QR ของการสแกนจ่าย (/pay/[id]) ถามสถานะทุก 4 วินาที (API ตรวจกับผู้ให้บริการให้)
 *   จ่ายแล้ว + ซื้อสำเร็จ = ไปหน้าคำสั่งซื้อเอง · ซื้อไม่สำเร็จ = บอกเหตุผลและยอดที่เข้ากระเป๋า
 */
export function ScanPayStatus({ id }: { id: string }) {
    const router = useRouter();
    const { data, error, isFetching, refetch } = useQuery({
        queryKey: ["scan-pay", id],
        queryFn: async () => {
            const result = await scanPayStatus(id);
            if (!result.ok) throw new Error(result.message);
            return result.data;
        },
        retry: 2,
        refetchOnWindowFocus: true, // กลับมาจากแอปธนาคาร = ตรวจให้ทันที
        // เน็ตสะดุดระหว่างรอก็ยังถามต่อ · จบแล้วหยุด
        refetchInterval: ({ state }) =>
            !state.data || ["done", "failed", "expired"].includes(state.data.status) ? false : state.data.status === "review" ? 30_000 : 4_000,
    });
    const qr = useTopupQr(data?.status === "waiting" ? data.topup.qr_url : null);
    const orderUrl = data?.order_id ? `${PAGES[data.kind].order}/${data.order_id}` : null;
    const status = data?.status;

    // มาจากปุ่มซื้อที่อยู่ล่างหน้า → ให้เห็นยอดโอนและ QR ทันที
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
    }, []);

    useEffect(() => {
        if (status === "done" && orderUrl) {
            celebrate("purchase", orderUrl);
            router.replace(orderUrl);
        }
        if (status === "failed") router.refresh(); // ยอดเงินและกระดิ่งแจ้งเตือนด้านบน
    }, [status, orderUrl, router]);

    if (!data)
        return error ? (
            <ErrorState hint={error.message}>
                <Button variant="outline" loading={isFetching} onClick={() => void refetch()}>ลองอีกครั้ง</Button>
            </ErrorState>
        ) : (
            <Skeleton className="mx-auto aspect-square w-full max-w-xs" />
        );

    const shopAgain = <Link href={PAGES[data.kind].shop} className={buttonVariants({ variant: "outline" })}>เลือกซื้อใหม่</Link>;
    if (status === "done")
        return (
            <SuccessState title="ชำระเงินและสั่งซื้อสำเร็จ" hint="กำลังพาไปหน้าคำสั่งซื้อ">
                {orderUrl && <Link href={orderUrl} className={buttonVariants()}>ดูคำสั่งซื้อ</Link>}
            </SuccessState>
        );
    if (status === "failed")
        return (
            <section role="status" className="space-y-4 rounded-2xl border border-border bg-card p-6 text-center">
                <h2 className="text-xl">ซื้อไม่สำเร็จ แต่เงินของคุณอยู่ครบ</h2>
                <p className="rounded-xl bg-success/15 px-4 py-3 text-success">
                    เงิน <b className="tabular-nums">{formatTHB(data.topup.net_satang)}</b> เข้ากระเป๋าแล้ว
                </p>
                <p className="text-sm text-muted-foreground">{data.title} · {data.message}</p>
                <div className="flex flex-wrap justify-center gap-2">
                    <Link href="/account/wallet" className={buttonVariants()}>ดูกระเป๋าเงิน</Link>
                    {shopAgain}
                </div>
            </section>
        );
    if (status === "expired")
        return (
            <ErrorState title="QR หมดอายุแล้ว" hint="ถ้าโอนไปแล้ว เงินจะเข้ากระเป๋าและมีแจ้งเตือน ไม่ต้องโอนซ้ำ">
                <Link href="/account/wallet" className={buttonVariants({ variant: "outline" })}>ดูกระเป๋าเงิน</Link>
                {shopAgain}
            </ErrorState>
        );
    if (status === "processing" || status === "review")
        return (
            <section role="status" className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-8 text-center">
                {status === "processing" && <Loader />}
                <h2 className="text-xl">{status === "processing" ? "ได้รับเงินแล้ว กำลังสั่งซื้อให้" : "ทีมงานกำลังตรวจยอดโอน"}</h2>
                <p className="text-sm text-muted-foreground">
                    {status === "processing"
                        ? "ปิดหน้านี้ได้ ระบบทำต่อให้และแจ้งเตือนเมื่อเสร็จ"
                        : `เก็บเลขอ้างอิง ${data.topup.reference_no ?? ""} ไว้ ตรวจแล้วเงินจะเข้ากระเป๋า`}
                </p>
            </section>
        );

    const { topup } = data;
    return (
        <section className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-5 text-center sm:p-6">
            <p className="break-words font-medium">{data.title}</p>
            <div className="w-full rounded-xl bg-primary/8 px-4 py-3">
                <p className="text-sm text-muted-foreground">ยอดที่ต้องโอน</p>
                <p className="font-display text-3xl tabular-nums text-primary">{formatTHB(topup.amount_satang)}</p>
                {topup.exact_amount && <p className="text-sm font-medium text-warning">โอนให้ตรงทุกสตางค์ ระบบจึงจะยืนยันเอง</p>}
            </div>
            <div className="aspect-square w-full max-w-xs">
                {qr.url ? (
                    <Image src={qr.url} alt="QR พร้อมเพย์สำหรับชำระเงิน" width={320} height={320} unoptimized className="size-full rounded-xl bg-white object-contain" />
                ) : qr.url === null ? (
                    <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 text-sm">
                        อ่าน QR ไม่สำเร็จ
                        <Button onClick={() => { qr.retry(); void refetch(); }}>โหลด QR อีกครั้ง</Button>
                    </div>
                ) : (
                    <Skeleton className="size-full" />
                )}
            </div>
            {topup.receiver_name && <p className="text-sm">ผู้รับเงิน <b>{topup.receiver_name}</b></p>}
            {topup.expires_at && <QrExpiry until={topup.expires_at} />}
            <div className="grid w-full max-w-xs gap-2">
                {qr.url && (
                    <a href={qr.url} download={`VARINZXIFY-${topup.reference_no ?? id}.png`} className={buttonVariants()}>บันทึก QR</a>
                )}
                <Button variant="soft" loading={isFetching} onClick={() => void refetch()}>โอนแล้ว ตรวจสถานะ</Button>
            </div>
            <dl className="w-full space-y-1 border-t border-border pt-3 text-sm tabular-nums">
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">ราคาสินค้า</dt><dd>{formatTHB(data.price_satang)}</dd></div>
                {topup.fee_satang > 0 && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">ค่าธรรมเนียม</dt><dd>{formatTHB(topup.fee_satang)}</dd></div>}
                {data.extra_satang > 0 && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">ส่วนเกิน เก็บเข้ากระเป๋า</dt><dd>{formatTHB(data.extra_satang)}</dd></div>}
            </dl>
            <p aria-live="polite" className="text-xs text-muted-foreground">
                รอเงินเข้า… ระบบสั่งซื้อให้เองทันทีที่ได้รับเงิน · ถ้าซื้อไม่สำเร็จ เงินเข้ากระเป๋าและแจ้งเตือนให้ทราบ
            </p>
        </section>
    );
}
