"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { checkOnlineTopup, startOnlineTopup } from "@/app/actions/account";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatTHB } from "@/lib/validators";

const methods = ["promptpay", "truemoney"] as const;
const labels = { promptpay: "PromptPay QR", truemoney: "TrueMoney Wallet" };

export default function WalletOnlineTopup({
    enabled,
    charge,
}: {
    enabled: Record<(typeof methods)[number], boolean>;
    charge?: string;
}) {
    const router = useRouter();
    const [method, setMethod] = useState(methods.find((m) => enabled[m]));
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
    useEffect(() => {
        if (status === "approved" || status === "rejected") router.refresh();
    }, [router, status]);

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
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-lg">เติมเงินอัตโนมัติ</h2>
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
                            <p className="font-display text-2xl">{formatTHB(result.data.amount_satang)}</p>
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
                            {status === "pending" && (
                                <p role="status" className="text-sm text-muted-foreground">
                                    รอยืนยันจากผู้ให้บริการ
                                </p>
                            )}
                            {result.data.qr_url && (
                                <div className="relative aspect-square w-full max-w-56 overflow-hidden rounded-xl bg-white ring-1 ring-border">
                                    <Image
                                        src={result.data.qr_url}
                                        alt="QR PromptPay สำหรับเติมเงิน"
                                        fill
                                        sizes="224px"
                                        className="object-contain"
                                        unoptimized
                                    />
                                </div>
                            )}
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
                        <Link
                            href={status === "approved" ? "/account/wallet" : "/account/wallet/topup"}
                            className={buttonVariants({ variant: "outline" })}
                        >
                            {status === "approved" ? "กลับกระเป๋าเงิน" : "เลือกรายการเติมเงินใหม่"}
                        </Link>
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
                    <fieldset disabled={working} className="flex flex-wrap gap-2">
                        <legend className="mb-2 text-sm text-muted-foreground">ช่องทางชำระเงิน</legend>
                        {methods
                            .filter((m) => enabled[m])
                            .map((m) => (
                                <Button
                                    key={m}
                                    type="button"
                                    size="sm"
                                    variant={method === m ? "default" : "outline"}
                                    aria-pressed={method === m}
                                    onClick={() => setMethod(m)}
                                >
                                    {labels[m]}
                                </Button>
                            ))}
                    </fieldset>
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
