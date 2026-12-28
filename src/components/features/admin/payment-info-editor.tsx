"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import BankAccounts, { buildSlipNote } from "@/components/features/payment/bank-accounts";
import { BankBadge } from "@/components/ui/bank-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { BANK_CODES, BANKS, type BankCode, type PaymentAccount, type PaymentInfo, visibleAccounts } from "@/lib/banks";
import type { CreditRules } from "@api/modules/wallet/credit-rules";

type Value = PaymentInfo & { promptpay?: boolean; truemoney?: boolean; bank_transfer?: boolean; wallet_credit?: CreditRules } & Record<
        string,
        unknown
    >;

const MAX_ACCOUNTS = 10;

function normalizeAccountNo(value: string, bank: BankCode) {
    if (bank !== "truemoney") return value.trim();
    return value
        .normalize("NFKC")
        .replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50))
        .replace(/[\s\p{Pd}]/gu, "");
}

/**
 * ข้อมูลรับชำระเงิน: เปิด/ปิดช่องทาง · บัญชีรับโอนหลายบัญชี (เลือกธนาคารจากไอคอน) · โน้ตกำกับสลิป
 * บันทึกเป็น setting key "payment_info" → API ตรวจด้วย settingSchemas.payment_info
 * (varinzxify-api/src/modules/settings/dtos/settings.dto.ts) และใช้ตรวจบัญชีผู้รับในสลิป (payments/slip-check.ts)
 */
export default function PaymentInfoEditor({ value, qrReady, gatewayIssues, canManagePayments }: {
    value: Value;
    qrReady?: boolean;
    gatewayIssues?: string[];
    canManagePayments: boolean;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [methods, setMethods] = useState({
        promptpay: value.promptpay === true,
        truemoney: value.truemoney === true,
        bank_transfer: value.bank_transfer === true,
        wallet_gift: value.wallet_gift === true,
    });
    const storedCredit = value.wallet_credit;
    const [credit, setCredit] = useState({
        min: String((storedCredit?.min_satang ?? 2000) / 100),
        max: String((storedCredit?.max_satang ?? 10_000_000) / 100),
        presets: (storedCredit?.presets ?? [5000, 10000, 20000, 50000]).map((n) => n / 100).join(", "),
        bank: String((storedCredit?.bank_fee_bps ?? 0) / 100),
        qr: String((storedCredit?.qr_fee_bps ?? 0) / 100),
        gift: String((storedCredit?.gift_fee_bps ?? 290) / 100),
        mode: storedCredit?.qr_provider ?? (value.promptpay === undefined ? "feelfreepay" : "omise"),
        receiver: storedCredit?.receiver_name ?? "",
    });
    const needsReceiver = methods.promptpay && credit.mode !== "omise" && !credit.receiver.trim();
    const qrIssues = [
        ...(!methods.promptpay ? ["ยังไม่ได้เปิด PromptPay QR"] : []),
        ...(needsReceiver ? ["กรอกชื่อผู้รับตามบัญชีร้านค้าที่อนุมัติ"] : []),
        ...(credit.mode === "feelfreepay" ? gatewayIssues ?? [
            canManagePayments ? "ตรวจสถานะคีย์ FeelFreePay ไม่ได้" : "ให้ผู้ดูแลการชำระเงินตรวจสอบคีย์ FeelFreePay",
        ] : []),
    ];
    // ข้อมูลเก่ามีแค่บัญชีเดียว → แปลงเป็นรายการให้แก้ต่อได้เลย
    const [rows, setRows] = useState<PaymentAccount[]>(() =>
        value.accounts?.length ? value.accounts : visibleAccounts(value),
    );
    const [picker, setPicker] = useState<number | null>(null);
    const [slipNote, setSlipNote] = useState(value.slip_note ?? "");
    const [withOrderNo, setWithOrderNo] = useState(value.slip_note_order_no !== false);
    const [errors, setErrors] = useState<Record<number, string>>({});

    const setRow = (i: number, patch: Partial<PaymentAccount>) => {
        setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
        setErrors((current) => ({ ...current, [i]: "" }));
    };
    const move = (i: number, d: -1 | 1) =>
        setRows((r) => {
            const j = i + d;
            if (j < 0 || j >= r.length) return r;
            const next = [...r];
            [next[i], next[j]] = [next[j]!, next[i]!];
            return next;
        });

    function save() {
        // ตรวจเบื้องต้นก่อนส่ง (API ตรวจซ้ำด้วย Zod)
        const errs: Record<number, string> = {};
        const accounts = rows.map((r) => ({
            ...r,
            account_no: normalizeAccountNo(r.account_no, r.bank),
            account_name: r.account_name.trim(),
            note: r.note.trim(),
        }));
        accounts.forEach((r, i) => {
            if (!r.account_name.trim()) errs[i] = "กรอกชื่อบัญชี";
            else if (r.bank === "truemoney") {
                if (!/^\d+$/.test(r.account_no)) errs[i] = "กรอกเบอร์มือถือ เลขบัตรประชาชน หรือชุดตัวเลขสำหรับ TrueMoney";
            } else if (!/^\d{6,20}$/.test(r.account_no)) errs[i] = "เลขบัญชีต้องเป็นตัวเลข 6–20 หลัก";
        });
        setErrors(errs);
        if (Object.keys(errs).length) return toast.error("ข้อมูลบัญชียังไม่ครบ");

        // ช่องเดิม (bank_name/account_no/promptpay_id) ยังมีที่อื่นอ่านอยู่ → เติมจากบัญชีแรกให้ตรงกัน
        const bank = rows.find((r) => r.enabled && !BANKS[r.bank].wallet);
        const pp = rows.find((r) => r.enabled && r.bank === "promptpay");
        const out = {
            ...value,
            ...methods,
            bank_name: bank ? BANKS[bank.bank].name : "",
            account_name: bank?.account_name ?? pp?.account_name ?? "",
            account_no: bank?.account_no ?? "",
            promptpay_id: pp?.account_no ?? undefined,
            accounts,
            slip_note: slipNote.trim(),
            slip_note_order_no: withOrderNo,
            wallet_credit: {
                min_satang: Math.round(Number(credit.min) * 100),
                max_satang: Math.round(Number(credit.max) * 100),
                presets: credit.presets.split(",").map((n) => Math.round(Number(n.trim()) * 100)),
                bank_fee_bps: Math.round(Number(credit.bank) * 100),
                qr_fee_bps: Math.round(Number(credit.qr) * 100),
                gift_fee_bps: Math.round(Number(credit.gift) * 100),
                qr_provider: credit.mode,
                receiver_name: credit.receiver.trim(),
            },
        };
        start(async () => {
            const r = await saveSetting("payment_info", out);
            toast.result(r, "บันทึกแล้ว");
            if (r.ok) router.refresh();
        });
    }

    return (
        <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card shadow-sm p-6">
            <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">ช่องทางที่เปิดให้ลูกค้าเลือก</legend>
                {(
                    [
                        ["promptpay", "PromptPay QR · เลือกผู้ให้บริการเติมเครดิตด้านล่าง"],
                        ["truemoney", "TrueMoney (Omise) · ยืนยันอัตโนมัติ"],
                        ["bank_transfer", "โอนเงิน + แนบสลิป · ใช้บัญชีด้านล่างกับช่องทางโอนที่เปิดอยู่"],
                        ["wallet_gift", "ซองทรูมันนี่ · โหมดทดสอบในฐานข้อมูลจำลอง"],
                    ] as const
                ).map(([k, label]) => (
                    <label key={k} className="flex items-center gap-3 text-sm">
                        <input
                            type="checkbox"
                            checked={methods[k]}
                            onChange={(e) => setMethods((m) => ({ ...m, [k]: e.target.checked }))}
                            className="size-4 accent-[var(--primary)]"
                        />
                        {label}
                    </label>
                ))}
            </fieldset>
            <fieldset className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-border p-4 sm:grid-cols-2">
                <legend className="px-1 text-sm font-semibold">ตั้งค่าเติมเครดิต</legend>
                <label className="grid gap-1.5 text-sm">ผู้ให้บริการ QR เติมเครดิต
                    <select value={credit.mode} onChange={(e) => setCredit({ ...credit, mode: e.target.value as CreditRules["qr_provider"] })} className="h-11 rounded-md border border-border bg-card px-3">
                        <option value="omise">Omise</option><option value="feelfreepay">FeelFreePay · เรียกเก็บจริง</option><option value="fluxgate">FluxGate · บัญชีกรุงไทย</option><option value="feelfreepay_sandbox">FeelFreePay UAT</option>
                    </select>
                </label>
                <label className="grid gap-1.5 text-sm">ชื่อผู้รับตามบัญชีร้านค้าที่อนุมัติ
                    <Input value={credit.receiver} maxLength={80} aria-invalid={needsReceiver} onChange={(e) => setCredit({ ...credit, receiver: e.target.value })} />
                </label>
                {([
                    ["min", "ขั้นต่ำ (บาท)"], ["max", "สูงสุด (บาท)"], ["bank", "ค่าธรรมเนียมโอนธนาคาร (%)"],
                    ["qr", "ค่าธรรมเนียม PromptPay (%)"], ["gift", "ค่าธรรมเนียมอั่งเปาในเดโม (%)"],
                ] as const).map(([field, label]) => <label key={field} className="grid gap-1.5 text-sm">{label}
                    <Input inputMode="decimal" type="number" min={0} step="0.01" value={credit[field]} onChange={(e) => setCredit({ ...credit, [field]: e.target.value })} />
                </label>)}
                <label className="grid gap-1.5 text-sm">ยอดแนะนำ (บาท คั่นด้วยจุลภาค)
                    <Input value={credit.presets} onChange={(e) => setCredit({ ...credit, presets: e.target.value })} />
                </label>
            </fieldset>
            <section className="space-y-2 rounded-xl border border-border p-4 text-sm" aria-label="สถานะ QR เติมเครดิต">
                <p className="font-medium">
                    QR เติมเครดิตตามค่าที่บันทึกไว้ · {qrReady === undefined ? "ตรวจไม่ได้ โปรดตรวจระบบกระเป๋าเงินและ API" : qrReady ? "เปิดให้ลูกค้าเลือกได้" : "ยังไม่พร้อมใช้งาน"}
                </p>
                {qrIssues.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                        {qrIssues.map((issue) => <li key={issue}>{issue}</li>)}
                    </ul>
                )}
                {credit.mode === "feelfreepay" && canManagePayments && (
                    <Link href="/admin/payments#feelfreepay-title" className="inline-block text-primary hover:underline">
                        ตั้งค่าคีย์และดู URL รับผลของ FeelFreePay
                    </Link>
                )}
                {credit.mode === "fluxgate" && (
                    <>
                        <p>รองรับบัญชีรับเงินกรุงไทยที่เชื่อมไว้ใน FluxGate ลูกค้าจะเห็นยอดที่มีเศษสตางค์ และได้เครดิตตามยอดที่โอนจริง</p>
                        <Link href="/admin/robux" className="inline-block text-primary hover:underline">ตั้งคีย์และ Webhook ของ FluxGate</Link>
                    </>
                )}
                {credit.mode === "feelfreepay_sandbox" && <p>UAT ใช้ได้กับฐานข้อมูลจำลองที่ตั้งค่า Token, Query Key และ Query URL สำหรับทดสอบแล้วเท่านั้น</p>}
                {credit.mode === "omise" && !qrReady && <p>ตรวจสอบการตั้งค่า Omise Secret Key ฝั่ง API</p>}
            </section>

            <div className="flex flex-col gap-3">
                <p className="text-sm font-medium">
                    บัญชีรับโอน ({rows.length}/{MAX_ACCOUNTS}) · บนสุดแสดงก่อน · ใช้ตรวจบัญชีผู้รับในสลิปด้วย
                </p>
                {rows.map((row, i) => {
                    const meta = BANKS[row.bank];
                    return (
                        <div key={i} className="flex flex-col gap-3 rounded-lg border border-border p-3">
                            <div className="flex flex-wrap items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setPicker(picker === i ? null : i)}
                                    aria-expanded={picker === i}
                                    aria-label={`เปลี่ยนธนาคาร (ตอนนี้: ${meta.name})`}
                                    className="flex items-center gap-2 rounded-full border border-input py-1 pe-4 ps-1 text-sm hover:bg-muted"
                                >
                                    <BankBadge bank={row.bank} />
                                    {meta.name}
                                </button>
                                <div className="ms-auto flex items-center gap-1">
                                    <label className="me-2 flex items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={row.enabled}
                                            onChange={(e) => setRow(i, { enabled: e.target.checked })}
                                            className="size-4 accent-[var(--primary)]"
                                        />
                                        แสดง
                                    </label>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        aria-label="เลื่อนขึ้น"
                                        onClick={() => move(i, -1)}
                                    >
                                        <ArrowUp aria-hidden="true" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        aria-label="เลื่อนลง"
                                        onClick={() => move(i, 1)}
                                    >
                                        <ArrowDown aria-hidden="true" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        aria-label={`ลบบัญชี ${meta.name}`}
                                        onClick={() => {
                                            setRows((r) => r.filter((_, j) => j !== i));
                                            setPicker(null);
                                        }}
                                    >
                                        <Trash2 aria-hidden="true" />
                                    </Button>
                                </div>
                            </div>

                            {picker === i && (
                                <div
                                    className="grid grid-cols-4 gap-2 sm:grid-cols-5"
                                    role="group"
                                    aria-label="เลือกธนาคาร"
                                >
                                    {BANK_CODES.map((code: BankCode) => (
                                        <button
                                            key={code}
                                            type="button"
                                            aria-pressed={row.bank === code}
                                            onClick={() => {
                                                setRow(i, { bank: code });
                                                setPicker(null);
                                            }}
                                            className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-[11px] leading-tight hover:bg-muted ${
                                                row.bank === code ? "border-primary bg-muted" : "border-transparent"
                                            }`}
                                        >
                                            <BankBadge bank={code} />
                                            <span className="text-center">{BANKS[code].short}</span>
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div className="grid gap-2 sm:grid-cols-2">
                                <label className="flex flex-col gap-1 text-xs">
                                    {row.bank === "truemoney"
                                        ? "เบอร์มือถือ / เลขบัตรประชาชน / ชุดตัวเลข"
                                        : meta.wallet
                                          ? "เบอร์มือถือ / เลขบัตรประชาชน"
                                          : "เลขบัญชี"}
                                    <Input
                                        inputMode="numeric"
                                        value={row.account_no}
                                        placeholder={meta.wallet ? "0812345678" : "เลขบัญชี 10–12 หลัก"}
                                        onChange={(e) => {
                                            const input = e.target.value;
                                            setRow(i, {
                                                account_no:
                                                    row.bank === "truemoney"
                                                        ? normalizeAccountNo(input, row.bank)
                                                        : input.replace(/\D/g, ""),
                                            });
                                        }}
                                    />
                                </label>
                                <label className="flex flex-col gap-1 text-xs">
                                    ชื่อบัญชี
                                    <Input
                                        value={row.account_name}
                                        placeholder="ชื่อ-นามสกุล ตามบัญชี"
                                        onChange={(e) => setRow(i, { account_name: e.target.value })}
                                    />
                                </label>
                                <label className="flex flex-col gap-1 text-xs sm:col-span-2">
                                    หมายเหตุใต้บัญชี (ไม่ใส่ก็ได้)
                                    <Input
                                        value={row.note}
                                        maxLength={120}
                                        placeholder="เช่น บัญชีหลัก โอนได้ตลอด 24 ชม."
                                        onChange={(e) => setRow(i, { note: e.target.value })}
                                    />
                                </label>
                            </div>
                            {errors[i] && <p className="text-xs text-destructive">{errors[i]}</p>}
                        </div>
                    );
                })}
                <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    className="w-fit"
                    disabled={rows.length >= MAX_ACCOUNTS}
                    onClick={() => {
                        setRows((r) => [
                            ...r,
                            { bank: "kbank", account_name: "", account_no: "", note: "", enabled: true },
                        ]);
                        setPicker(rows.length);
                    }}
                >
                    <Plus aria-hidden="true" /> เพิ่มบัญชี
                </Button>
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-4">
                <label className="flex flex-col gap-1 text-sm font-medium">
                    โน้ตกำกับสลิป (ไม่ใส่ก็ได้)
                    <Input
                        value={slipNote}
                        maxLength={200}
                        placeholder="เช่น ซื้อแอปพรีเมียม varinzxify"
                        onChange={(e) => setSlipNote(e.target.value)}
                    />
                </label>
                <p className="text-xs text-muted-foreground">
                    ใส่แล้วลูกค้าเห็นปุ่ม &ldquo;คัดลอกโน้ต&rdquo; ไว้วางในช่องบันทึกตอนโอน · เว้นว่าง = ไม่แสดง
                </p>
                <label className="flex items-center gap-3 text-sm">
                    <input
                        type="checkbox"
                        checked={withOrderNo}
                        onChange={(e) => setWithOrderNo(e.target.checked)}
                        className="size-4 accent-[var(--primary)]"
                    />
                    ต่อท้ายโน้ตด้วยเลขคำสั่งซื้ออัตโนมัติ
                </label>
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-4">
                <p className="text-sm font-medium">ตัวอย่างช่องทางชำระค่าสินค้า</p>
                <ul className="flex flex-wrap gap-2 text-xs">
                    {methods.promptpay && <li className="rounded-full bg-muted px-3 py-1">PromptPay QR</li>}
                    {methods.truemoney && <li className="rounded-full bg-muted px-3 py-1">TrueMoney Wallet</li>}
                    {methods.bank_transfer && <li className="rounded-full bg-muted px-3 py-1">โอนเงินแล้วแนบสลิป</li>}
                </ul>
                {!Object.values(methods).some(Boolean) && (
                    <p className="text-sm text-muted-foreground">ยังไม่ได้เปิดช่องทางชำระเงินในรายการนี้</p>
                )}
                {methods.bank_transfer && (
                    <BankAccounts
                        accounts={rows.filter((r) => r.enabled && r.account_no)}
                        slipNote={buildSlipNote(slipNote, withOrderNo, "[เลขคำสั่งซื้อ]")}
                    />
                )}
            </div>

            <div className="flex items-center gap-3 border-t border-border pt-4">
                <Button type="button" loading={pending} onClick={save}>
                    บันทึก
                </Button>
            </div>
        </div>
    );
}
