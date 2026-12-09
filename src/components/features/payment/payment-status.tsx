"use client";

import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { getPaymentStatus } from "@/app/actions/shop";
import { Skeleton } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ErrorState, SuccessState } from "@/components/ui/states";
import { formatTHB } from "@/lib/validators";

import SlipUpload from "./slip-upload";

type Bank = { bank_name: string; account_name: string; account_no: string; promptpay_id?: string };

/** แสดง QR/ข้อมูลโอน และตรวจสถานะทุก 3 วินาทีระหว่างรอจ่าย (หยุดเมื่อจ่ายแล้วหรือหมดเวลา) */
export default function PaymentStatus({ orderId, bank }: { orderId: string; bank: Bank }) {
    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ["payment", orderId],
        queryFn: async () => {
            const res = await getPaymentStatus(orderId);
            if (!res.ok) throw new Error(res.message);
            return res.data;
        },
        refetchInterval: (q) => (q.state.data?.status === "pending" ? 3000 : false),
    });

    if (isLoading) return <Skeleton className="mx-auto aspect-square w-full max-w-xs rounded-xl" />;
    if (isError || !data)
        return (
            <ErrorState hint="โหลดสถานะไม่สำเร็จ">
                <Button variant="outline" onClick={() => refetch()}>
                    ลองอีกครั้ง
                </Button>
            </ErrorState>
        );

    if (["paid", "processing", "delivered"].includes(data.status)) {
        return (
            <SuccessState
                title="ชำระเงินสำเร็จ"
                hint={
                    data.status === "delivered"
                        ? "ส่งมอบสินค้าแล้ว ดูข้อมูลการใช้งานได้ที่หน้าคำสั่งซื้อ"
                        : "ทีมงานกำลังส่งมอบ จะแจ้งเตือนทางอีเมล"
                }
            >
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
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-muted/50 p-4 text-sm">
                        <dt className="text-muted-foreground">ธนาคาร</dt>
                        <dd>{bank.bank_name}</dd>
                        <dt className="text-muted-foreground">ชื่อบัญชี</dt>
                        <dd>{bank.account_name}</dd>
                        <dt className="text-muted-foreground">เลขบัญชี</dt>
                        <dd className="font-medium tabular-nums">{bank.account_no}</dd>
                        {bank.promptpay_id && (
                            <>
                                <dt className="text-muted-foreground">พร้อมเพย์</dt>
                                <dd className="font-medium tabular-nums">{bank.promptpay_id}</dd>
                            </>
                        )}
                        <dt className="text-muted-foreground">ยอดที่ต้องโอน</dt>
                        <dd className="font-semibold text-primary">{formatTHB(data.amount_satang)} (ตรงทุกสตางค์)</dd>
                    </dl>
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
