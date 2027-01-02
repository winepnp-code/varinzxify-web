"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { celebrate } from "@/components/effects/celebrate";
import { checkOnlineTopup, startOnlineTopup } from "@/app/actions/account";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTHB } from "@/lib/validators/money";
import { CreditSummary } from "./credit-summary";
import { useTopupQr } from "./use-topup-qr";

export type OnlineTopupMethod = "promptpay" | "truemoney";
const labels = { promptpay: "PromptPay QR", truemoney: "TrueMoney Wallet" };

export default function WalletOnlineTopup({
    method,
    charge,
    embedded = false,
    onChoose,
}: {
    method?: OnlineTopupMethod;
    charge?: string;
    embedded?: boolean;
    onChoose?: () => void;
}) {
    const router = useRouter();
    const [amount, setAmount] = useState("");
    const [working, setWorking] = useState(false);
    const [problem, setProblem] = useState("");

    const result = useQuery({
        queryKey: ["wallet-topup", charge],
        enabled: Boolean(charge),
        queryFn: async () => {
            const res = await checkOnlineTopup(charge!);
            if (!res.ok) throw new Error(res.message);
            return res.data;
        },
        retry: false,
        refetchInterval: (query) =>
            query.state.status === "success" && query.state.data?.status === "pending" ? 8000 : false,
    });
    const status = result.data?.status;
    const {url: qrUrl, retry} = useTopupQr(status === "pending" ? result.data?.qr_url : null);
    useEffect(() => {
        if (status === "approved" || status === "rejected") router.refresh();
        if (status === "approved") celebrate("topup", charge);
    }, [router, status, charge]);

    async function start() {
        if (!method || working) return;
        const satang = Math.round(Number(amount) * 100);
        if (!Number.isSafeInteger(satang) || satang < 2000 || satang > 10_000_000) {
            setProblem("ระบุยอดเติมเงินระหว่าง 20 ถึง 100,000 บาท");
            return;
        }
        setWorking(true);
        setProblem("");
        try {
            const response = await startOnlineTopup({ method, amount_satang: satang });
            if (!response.ok) {
                setProblem(response.message);
                return;
            }
            router.push(`/account/wallet/topup?charge=${response.data.id}`);
        } catch {
            setProblem("เริ่มรายการเติมเงินไม่ได้ กรุณาลองใหม่");
        } finally {
            setWorking(false);
        }
    }

    if (!charge && !method) return null;
    return (
        <section className={embedded ? "space-y-4" : "space-y-4 rounded-2xl border border-border bg-card p-5"}>
            {!embedded && <h2 className="text-lg">{method ? "ระบุยอดเติมเงิน" : "สถานะการเติมเงิน"}</h2>}
            {charge ? (
                <>
                    {result.isPending && (
                        <p role="status" className="text-sm">
                            กำลังตรวจสอบสถานะ…
                        </p>
                    )}
                    {result.isError && (
                        <p role="alert" className="text-sm text-destructive">
                            {result.error.message}
                        </p>
                    )}
                    {result.data && (
                        <div className="space-y-3">
                            <p className="text-sm text-muted-foreground">{labels[result.data.method]}</p>
                            <p className="rounded-xl bg-pastel-lavender px-3 py-2 text-center font-display text-3xl text-foreground">{formatTHB(result.data.amount_satang)}</p>
                            {result.data.receiver_name && <p className="text-center font-medium">{result.data.receiver_name}</p>}
                            {result.data.sandbox && <p className="text-center text-sm text-warning">FeelFreePay UAT · สำหรับทดสอบ</p>}
                            {status === "pending" && result.data.exact_amount && (
                                <p className="text-center text-sm font-medium text-warning">โอนให้ตรงทุกสตางค์ตามยอดนี้ เงินจึงจะเข้าอัตโนมัติ</p>
                            )}
                            {status === "pending" && result.data.qr_url && (
                                <div data-topup-qr className="mx-auto aspect-square w-full max-w-sm">
                                    {qrUrl ? (
                                        <Image
                                            src={qrUrl}
                                            alt="QR PromptPay สำหรับเติมเงิน"
                                            width={384}
                                            height={384}
                                            className="size-full bg-white object-contain"
                                            unoptimized
                                        />
                                    ) : qrUrl === null ? (
                                        <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm">
                                            อ่าน QR ไม่สำเร็จ ลองโหลดรูปเดิมอีกครั้ง
                                            <Button type="button" onClick={() => { retry(); void result.refetch(); }}>โหลด QR อีกครั้ง</Button>
                                        </div>
                                    ) : (
                                        <Skeleton className="size-full" />
                                    )}
                                </div>
                            )}
                            {status === "pending" && result.data.expires_at && <QrExpiry until={result.data.expires_at} />}
                            {result.data.reference_no && <p className="break-all text-center text-xs text-muted-foreground">เลขอ้างอิง {result.data.reference_no}</p>}
                            {status === "approved" && (
                                <p role="status" className="text-sm text-success">
                                    เติมเงินสำเร็จ ยอดเข้ากระเป๋าแล้ว
                                </p>
                            )}
                            {status === "rejected" && (
                                <p role="status" className="text-sm text-destructive">
                                    รายการไม่สำเร็จหรือหมดเวลา
                                </p>
                            )}
                            {status === "expired" && <p role="status" className="text-sm text-warning">QR หมดอายุแล้ว เลือกสร้างรายการใหม่ได้</p>}
                            {status === "reconcile" && <p role="status" className="text-sm text-warning">กำลังตรวจสอบยอด กรุณาเก็บเลขอ้างอิงไว้</p>}
                            {status === "pending" && (
                                <p role="status" className="text-sm text-muted-foreground">
                                    รอยืนยันจากผู้ให้บริการ
                                </p>
                            )}
                            <CreditSummary quote={result.data} />
                            {qrUrl && <a className={buttonVariants({ className: "w-full bg-primary text-primary-foreground hover:bg-primary/90" })} href={qrUrl} download={`VARINZXIFY-${result.data.reference_no ?? charge}.png`} target="_blank" rel="noreferrer">บันทึก QR</a>}
                            {result.data.authorize_uri && (
                                <a href={result.data.authorize_uri} className={buttonVariants()}>
                                    เปิด TrueMoney เพื่อเติมเงิน
                                </a>
                            )}
                        </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                        {(status === "pending" || result.isError) && (
                            <Button variant="soft" loading={result.isFetching} onClick={() => void result.refetch()}>
                                ตรวจสถานะ
                            </Button>
                        )}
                        {onChoose && status !== "approved" ? (
                            <Button variant="outline" onClick={onChoose}>เลือกรายการเติมเงินใหม่</Button>
                        ) : (
                            <Link href={status === "approved" ? "/account/wallet" : "/account/wallet/topup"}
                                className={buttonVariants({ variant: "outline" })}>
                                {status === "approved" ? "กลับกระเป๋าเงิน" : "เลือกรายการเติมเงินใหม่"}
                            </Link>
                        )}
                    </div>
                </>
            ) : (
                <form
                    className="space-y-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void start();
                    }}
                >
                    <label className="block space-y-1 text-sm">
                        <span>จำนวนเงิน (บาท)</span>
                        <Input
                            type="number"
                            inputMode="decimal"
                            min={20}
                            max={100000}
                            step="0.01"
                            required
                            value={amount}
                            onChange={(event) => setAmount(event.target.value)}
                            placeholder="เช่น 500"
                        />
                    </label>
                    {problem && (
                        <p role="alert" className="text-sm text-destructive">
                            {problem}
                        </p>
                    )}
                    <Button type="submit" loading={working}>
                        {method === "promptpay" ? "สร้าง QR เติมเงิน" : "เริ่มเติมเงินด้วย TrueMoney"}
                    </Button>
                </form>
            )}
        </section>
    );
}

export function QrExpiry({ until }: { until: string }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);
    const seconds = Math.max(0, Math.ceil((Date.parse(until) - now) / 1000));
    return <p className="rounded-lg bg-pastel-pink p-2 text-center text-sm text-foreground tabular-nums">เหลือเวลา {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>;
}
