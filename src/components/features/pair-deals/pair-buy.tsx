"use client";

import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, QrCode, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { buyPair, pairAppInfo } from "@/app/actions/pair-deals";
import { celebrate } from "@/components/effects/celebrate";
import { PayMethodPicker, usePayMethod } from "@/components/features/scan-pay/pay-method";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/label";
import { Loader } from "@/components/ui/loaders/loader";
import { Modal, toast } from "@/components/ui/overlay";
import { formatTHB } from "@/lib/validators/money";

import type { PairOffer } from "./pair-card";

/** ผลที่ยังไม่แน่ว่า API ซื้อไปแล้วหรือไม่ → ใช้เลขคำขอเดิม กดใหม่ได้คำสั่งซื้อเดิม ไม่หักเงินซ้ำ */
const UNSURE = new Set(["api_unreachable", "http_error", "internal_error", "rate_limited"]);

/** ปุ่ม "ซื้อคู่" + หน้าต่างยืนยัน ← pair-card.tsx · จ่ายด้วยยอดเงินหรือสแกนพร้อมเพย์ */
export default function PairBuy({ deal, balance, loggedIn, soldOut }: {
    deal: PairOffer;
    balance: number | null;
    loggedIn: boolean;
    soldOut: boolean;
}) {
    const [open, setOpen] = useState(false);
    const path = usePathname();
    const names = deal.apps.map((a) => a.product_name).join(" + ");
    if (soldOut) return <Button size="sm" variant="soft" disabled>สินค้าหมด</Button>;
    if (!loggedIn)
        return (
            <Button size="sm" asChild>
                <Link href={`/login?next=${encodeURIComponent(path)}`}>เข้าสู่ระบบเพื่อซื้อคู่</Link>
            </Button>
        );
    return (
        <>
            <Button size="sm" aria-label={`ซื้อคู่ ${names}`} onClick={() => setOpen(true)}>ซื้อคู่</Button>
            {/* เนื้อหาเริ่มใหม่ทุกครั้งที่เปิด จึงไม่ค้างค่าจากรอบก่อน */}
            {open && <PairDialog deal={deal} balance={balance} names={names} onClose={() => setOpen(false)} />}
        </>
    );
}

function PairDialog({ deal, balance, names, onClose }: { deal: PairOffer; balance: number | null; names: string; onClose: () => void }) {
    const router = useRouter();
    const [qty, setQty] = useState(1);
    const [inputs, setInputs] = useState<Record<string, Record<string, string>>>({});
    const [accepted, setAccepted] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, start] = useTransition();
    const request = useRef<{ intent: string; id: string } | null>(null);
    const info = useQuery({
        queryKey: ["pair-info", deal.id],
        queryFn: async () => {
            const res = await pairAppInfo(deal.apps.map(({ product_id, variant_id }) => ({ product_id, variant_id })));
            return res.ok && res.data.length === 2 ? res.data : null;
        },
    });
    const total = deal.price_satang * qty;
    const pay = usePayMethod({ total, balance });
    const max = Math.min(5, deal.available);
    const apps = (info.data ?? []).map((detail) => ({ detail, app: deal.apps.find((a) => a.variant_id === detail.variant_id)! }));
    const rules = apps.flatMap(({ detail, app }) => detail.rules.map((r) => ({ ...r, app: app.product_name })));
    const short = pay.method === "wallet" && balance !== null && balance < total;

    function buy() {
        setError(null);
        for (const { detail, app } of apps)
            for (const f of detail.buyer_fields)
                if (f.required && !inputs[app.variant_id]?.[f.key]?.trim()) return setError(`กรุณากรอก${f.label} ของ ${app.product_name}`);
        if (rules.length && !accepted) return setError("กรุณายอมรับเงื่อนไขก่อนซื้อ");
        const input = { deal_id: deal.id, quantity: qty, expected_satang: total, inputs };
        start(async () => {
            if (pay.method === "scan") {
                const problem = await pay.scan("pair", input);
                if (problem) setError(problem);
                return;
            }
            const intent = JSON.stringify(input);
            if (request.current?.intent !== intent) request.current = { intent, id: crypto.randomUUID() };
            const res = await buyPair({ ...input, idempotency_key: request.current.id });
            if (!res.ok) {
                if (!UNSURE.has(res.code)) request.current = null;
                setError(res.message);
                router.refresh(); // ราคาหรือจำนวนที่เหลือเปลี่ยน → การ์ดแสดงค่าใหม่
                return;
            }
            toast.success("ซื้อคู่สำเร็จ รับข้อมูลทั้ง 2 แอปได้ทันที");
            celebrate("purchase", res.data.order_id);
            router.push(`/account/orders/${res.data.order_id}`);
            router.refresh(); // ยอดเงินบนแถบเมนูเปลี่ยนทันที
        });
    }

    return (
        <Modal
            open
            onOpenChange={(next) => !next && !pending && onClose()}
            title="ซื้อคู่ถูกกว่า"
            description={names}
            footer={
                <Button size="lg" className="w-full" loading={pending} disabled={!info.data || max < 1} onClick={buy}>
                    {pending ? null : pay.method === "scan" ? <QrCode aria-hidden="true" /> : <Wallet aria-hidden="true" />}
                    {pay.method === "scan" ? "สร้าง QR ชำระเงิน" : "ซื้อทั้งคู่ด้วยยอดเงิน"} {formatTHB(total)}
                </Button>
            }
        >
            {info.isPending ? (
                <div className="grid min-h-40 place-items-center"><Loader /></div>
            ) : !info.data ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    โหลดข้อมูลไม่สำเร็จ{" "}
                    <button type="button" className="text-primary underline" onClick={() => void info.refetch()}>ลองใหม่</button>
                </p>
            ) : (
                <div className="flex flex-col gap-4 text-sm">
                    <div className="flex items-center justify-between gap-3">
                        <span>จำนวนคู่ <span className="text-muted-foreground">(เหลือ {deal.available} คู่)</span></span>
                        <span className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" aria-label="ลดจำนวนคู่" disabled={qty <= 1 || pending} onClick={() => setQty(qty - 1)}>
                                <Minus aria-hidden="true" />
                            </Button>
                            <b className="w-8 text-center tabular-nums" aria-live="polite">{qty}</b>
                            <Button variant="ghost" size="icon" aria-label="เพิ่มจำนวนคู่" disabled={qty >= max || pending} onClick={() => setQty(qty + 1)}>
                                <Plus aria-hidden="true" />
                            </Button>
                        </span>
                    </div>

                    {apps.filter(({ detail }) => detail.buyer_fields.length).map(({ detail, app }) => (
                        <fieldset key={app.variant_id} className="flex flex-col gap-2">
                            <legend className="mb-1 font-medium">{app.product_name}</legend>
                            {detail.buyer_fields.map((f) => (
                                <label key={f.key} className="flex flex-col gap-1">
                                    <span>{f.label}{f.required && <span className="text-destructive"> *</span>}</span>
                                    <Input
                                        type={f.kind === "email" ? "email" : "text"}
                                        maxLength={300}
                                        value={inputs[app.variant_id]?.[f.key] ?? ""}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            setInputs((all) => ({ ...all, [app.variant_id]: { ...all[app.variant_id], [f.key]: value } }));
                                        }}
                                    />
                                </label>
                            ))}
                        </fieldset>
                    ))}

                    {rules.length > 0 && (
                        <div className="rounded-xl bg-muted/50 p-3">
                            <details>
                                <summary className="cursor-pointer font-medium">เงื่อนไขก่อนซื้อของทั้ง 2 แอป</summary>
                                <ul className="mt-2 flex flex-col gap-2">
                                    {rules.map((r, i) => (
                                        <li key={i}>
                                            <b className="font-medium">{r.app}: {r.title}</b>
                                            <p className="whitespace-pre-line text-muted-foreground">{r.body}</p>
                                        </li>
                                    ))}
                                </ul>
                            </details>
                            <label className="mt-3 flex items-center gap-2">
                                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="size-4 accent-primary" />
                                ยอมรับเงื่อนไข
                            </label>
                        </div>
                    )}

                    <PayMethodPicker pay={pay} disabled={pending} />

                    <dl className="grid grid-cols-2 gap-y-1 tabular-nums">
                        <dt className="text-muted-foreground">{deal.tier === "reseller" ? "ราคาตัวแทนรวม" : "ราคาซื้อแยก"}</dt>
                        <dd className="text-right">{formatTHB(deal.base_satang * qty)}</dd>
                        <dt className="text-muted-foreground">ส่วนลดซื้อคู่</dt>
                        <dd className="text-right text-success">-{formatTHB(deal.off_satang * qty)}</dd>
                        <dt className="font-medium">ยอดชำระ</dt>
                        <dd className="text-right font-semibold">{formatTHB(total)}</dd>
                        {balance !== null && pay.method === "wallet" && (
                            <>
                                <dt className="text-muted-foreground">ยอดเงินในเว็บ</dt>
                                <dd className={short ? "text-right text-destructive" : "text-right"}>{formatTHB(balance)}</dd>
                            </>
                        )}
                    </dl>
                    {short && (
                        <p className="text-warning">
                            ยอดเงินไม่พอ <Link href="/account/wallet" className="text-primary underline">เติมเงิน</Link>
                        </p>
                    )}
                    <FieldError>{error}</FieldError>
                </div>
            )}
        </Modal>
    );
}
