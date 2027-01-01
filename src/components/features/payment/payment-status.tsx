"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleCheck, Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { celebrate } from "@/components/effects/celebrate";
import { getPaidOrder, getPaymentStatus } from "@/app/actions/shop";
import { canPrint, ReceiptPrinter } from "@/components/features/account/receipt-printer";
import { Skeleton } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ErrorState, SuccessState } from "@/components/ui/states";
import { type PaymentInfo, visibleAccounts } from "@/lib/banks";
import { formatTHB } from "@/lib/validators/money";

import BankAccounts, { buildSlipNote } from "./bank-accounts";
import SlipUpload from "./slip-upload";

/** แสดง QR/ข้อมูลโอน และตรวจสถานะทุก 3 วินาทีระหว่างรอจ่าย (หยุดเมื่อจ่ายแล้วหรือหมดเวลา) */
export default function PaymentStatus({
    orderId,
    bank,
    storeName,
}: {
    orderId: string;
    bank: PaymentInfo;
    storeName: string;
}) {
    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ["payment", orderId],
        queryFn: async () => {
            const res = await getPaymentStatus(orderId);
            if (!res.ok) throw new Error(res.message);
            return res.data;
        },
        refetchInterval: (q) => (q.state.data?.status === "pending" ? 3000 : false),
    });

    // คำสั่งซื้อที่เลือกสแกนพร้อมเพย์ไว้ → QR อยู่ที่ /pay/[id] (scan-pay)
    const router = useRouter();
    const scanId = data?.scan_id;
    useEffect(() => {
        if (scanId) router.replace(`/pay/${scanId}`);
    }, [scanId, router]);

    // จ่ายสำเร็จ → ฉลอง 1 ครั้งต่อคำสั่งซื้อ (เปิดหน้าเดิมซ้ำไม่เล่นอีก)
    const paid = ["paid", "processing", "delivered"].includes(data?.status ?? "");
    useEffect(() => {
        if (paid) celebrate("purchase", orderId);
    }, [paid, orderId]);

    // จ่ายแล้ว + เป็นเจ้าของบัญชี → ดึงรายการมาพิมพ์ใบสรุป (ไม่ได้ล็อกอิน/โหลดไม่ได้ = แสดงแค่ข้อความสำเร็จ)
    const { data: printed, isLoading: printing } = useQuery({
        queryKey: ["paid-order", orderId],
        enabled: paid,
        staleTime: Infinity,
        queryFn: async () => {
            const res = await getPaidOrder(orderId);
            return res.ok && canPrint(res.data) ? res.data : null;
        },
    });

    if (isLoading || scanId) return <Skeleton className="mx-auto aspect-square w-full max-w-xs rounded-xl" />;
    if (isError || !data)
        return (
            <ErrorState hint="โหลดสถานะไม่สำเร็จ">
                <Button variant="outline" onClick={() => refetch()}>
                    ลองอีกครั้ง
                </Button>
            </ErrorState>
        );

    if (paid) {
        if (printing) return <Skeleton className="mx-auto h-96 w-full max-w-xs rounded-xl" />;
        const hint =
            data.status === "delivered" ? "ส่งมอบสินค้าแล้ว ดูข้อมูลการใช้งานได้ที่หน้าคำสั่งซื้อ" : "ทีมงานกำลังส่งมอบ จะแจ้งเตือนทางอีเมล";
        // ใบสรุปอยู่บนสุด ให้เห็นตอนพิมพ์บนมือถือโดยไม่ต้องเลื่อนจอ
        if (printed)
            return (
                <div className="flex flex-col items-center gap-4 text-center">
                    <div role="status">
                        <p className="flex items-center justify-center gap-2 font-display text-xl">
                            <CircleCheck className="size-6 text-success" aria-hidden="true" />
                            ชำระเงินสำเร็จ
                        </p>
                        <p className="text-sm text-muted-foreground">{hint}</p>
                    </div>
                    <ReceiptPrinter order={printed} storeName={storeName} printing />
                    <Link href={`/account/orders/${orderId}`} className={buttonVariants()}>
                        ดูคำสั่งซื้อ
                    </Link>
                </div>
            );
        return (
            <SuccessState title="ชำระเงินสำเร็จ" hint={hint}>
                <p className="text-sm">
                    เลขคำสั่งซื้อ <b>{data.order_no}</b>
                </p>
                <Link href="/orders" className={buttonVariants()}>
                    ดูคำสั่งซื้อ
                </Link>
            </SuccessState>
        );
    }
    if (data.status !== "pending") {
        return (
            <ErrorState
                title="คำสั่งซื้อหมดเวลาหรือยกเลิกแล้ว"
                hint="สินค้าที่จองไว้ถูกคืนเข้าระบบ หากชำระเงินไปแล้วกรุณาติดต่อร้านพร้อมเลขคำสั่งซื้อ"
            >
                <p className="text-sm">
                    เลขคำสั่งซื้อ <b>{data.order_no}</b>
                </p>
                <Link href="/products" className={buttonVariants({ variant: "outline" })}>
                    เลือกซื้อใหม่
                </Link>
            </ErrorState>
        );
    }

    const p = data.payment;
    return (
        <div className="flex flex-col items-center gap-5 rounded-xl border border-border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">คำสั่งซื้อ {data.order_no}</p>
            <p className="font-display text-3xl">{formatTHB(data.amount_satang)}</p>
            {data.reserved_until && <Countdown until={data.reserved_until} />}

            {p?.qr_url && (
                <>
                    <div className="relative aspect-square w-full max-w-xs overflow-hidden rounded-xl bg-white p-3 ring-1 ring-border">
                        <Image
                            src={p.qr_url}
                            alt="QR PromptPay สำหรับชำระเงิน"
                            fill
                            sizes="320px"
                            className="object-contain"
                            unoptimized
                        />
                    </div>
                    <p className="text-sm text-muted-foreground">สแกนด้วยแอปธนาคาร ระบบจะยืนยันอัตโนมัติ ไม่ต้องแนบสลิป</p>
                </>
            )}
            {p?.authorize_uri && (
                <a href={p.authorize_uri} className={buttonVariants({ size: "lg" })}>
                    ไปชำระที่ TrueMoney
                </a>
            )}
            {p?.method === "bank_transfer" && (
                <div className="flex w-full flex-col gap-4 text-left">
                    {/* ขั้นตอนโอน 3 ข้อ ให้ลูกค้าทำตามได้ทันที */}
                    <ol className="grid gap-1.5 rounded-xl bg-muted/50 p-3 text-sm">
                        {[
                            "โอนเงินตามยอดด้านล่างให้ตรงทุกสตางค์",
                            "แนบรูปสลิปแล้วกด «ส่งสลิป»",
                            "รอตรวจ ระบบส่งสินค้าให้อัตโนมัติเมื่อผ่าน",
                        ].map((step, i) => (
                            <li key={step} className="flex items-center gap-2">
                                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                                    {i + 1}
                                </span>
                                {step}
                            </li>
                        ))}
                    </ol>
                    <p className="flex items-baseline justify-between gap-3 rounded-xl bg-pastel-peach/60 px-4 py-3 text-sm">
                        <span className="text-muted-foreground">ยอดที่ต้องโอน</span>
                        <span className="font-semibold text-primary">{formatTHB(data.amount_satang)} (ตรงทุกสตางค์)</span>
                    </p>
                    {/* บัญชีรับโอน + ปุ่มคัดลอก + โน้ตสลิป → ตั้งค่าที่หลังบ้าน /admin/settings/payment_info */}
                    <BankAccounts
                        accounts={visibleAccounts(bank)}
                        slipNote={buildSlipNote(bank.slip_note, bank.slip_note_order_no, data.order_no)}
                    />
                    <SlipUpload paymentId={p.id} amountSatang={data.amount_satang} orderId={orderId} />
                </div>
            )}
            <p aria-live="polite" className="text-xs text-muted-foreground">
                กำลังรอการชำระเงิน…
            </p>
        </div>
    );
}

function Countdown({ until }: { until: string }) {
    const [left, setLeft] = useState(() => Math.max(0, new Date(until).getTime() - Date.now()));
    useEffect(() => {
        const t = setInterval(() => setLeft(Math.max(0, new Date(until).getTime() - Date.now())), 1000);
        return () => clearInterval(t);
    }, [until]);
    const m = Math.floor(left / 60000);
    const s = Math.floor((left % 60000) / 1000);
    return (
        <p className="flex items-center gap-1.5 rounded-full bg-pastel-peach px-3 py-1 text-sm text-warning">
            <Clock className="size-4" aria-hidden="true" />
            จองสินค้าไว้ให้อีก{" "}
            <span className="tabular-nums">
                {m}:{String(s).padStart(2, "0")}
            </span>{" "}
            นาที
        </p>
    );
}
