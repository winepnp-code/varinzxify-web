"use client";

import { ArrowDown, ArrowUp, Banknote, Gift, Plus, QrCode, Smartphone, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import BankAccounts, { buildSlipNote } from "@/components/features/payment/bank-accounts";
import { BankBadge } from "@/components/ui/bank-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import { BANK_CODES, BANKS, type BankCode, type PaymentAccount, type PaymentInfo, visibleAccounts } from "@/lib/banks";
import { cn } from "@/lib/utils";
import type { CreditRules } from "@api/modules/wallet/credit-rules";

type Value = PaymentInfo & {
    promptpay?: boolean;
    truemoney?: boolean;
    bank_transfer?: boolean;
    wallet_credit?: CreditRules;
} & Record<string, unknown>;

const MAX_ACCOUNTS = 10;
const CARD = "min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5";
const METHODS = [
    ["promptpay", "PromptPay QR", "ผ่านผู้ให้บริการ QR ที่เลือก", QrCode],
    ["truemoney", "TrueMoney", "ผ่าน Omise ยืนยันอัตโนมัติ", Smartphone],
    ["bank_transfer", "โอนเงิน + แนบสลิป", "ใช้บัญชีรับโอนด้านล่าง", Banknote],
    ["wallet_gift", "ซองทรูมันนี่", "โหมดทดสอบในฐานข้อมูลจำลอง", Gift],
] as const;

function normalizeAccountNo(value: string, bank: BankCode) {
    if (bank !== "truemoney") return value.trim();
    return value
        .normalize("NFKC")
        .replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50))
        .replace(/[\s\p{Pd}]/gu, "");
}

/**
 * ข้อมูลรับชำระเงิน (หน้า /admin/money): เปิด/ปิดช่องทาง · บัญชีรับโอนหลายบัญชี (เลือกธนาคารจากไอคอน) · โน้ตกำกับสลิป
 * บันทึกเป็น setting key "payment_info" → API ตรวจด้วย settingSchemas.payment_info
 * (varinzxify-api/src/modules/settings/dtos/settings.dto.ts) และใช้ตรวจบัญชีผู้รับในสลิป (payments/slip-check.ts)
 */
export default function PaymentInfoEditor({ value }: { value: Value }) {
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
        min: String((storedCredit?.min_satang ?? 500) / 100),
        max: String((storedCredit?.max_satang ?? 10_000_000) / 100),
        presets: (storedCredit?.presets ?? [5000, 10000, 20000, 50000]).map((n) => n / 100).join(", "),
        bank: String((storedCredit?.bank_fee_bps ?? 0) / 100),
        qr: String((storedCredit?.qr_fee_bps ?? 0) / 100),
        gift: String((storedCredit?.gift_fee_bps ?? 290) / 100),
    });
    // ข้อมูลเก่ามีแค่บัญชีเดียว → แปลงเป็นรายการให้แก้ต่อได้เลย
    const [rows, setRows] = useState<PaymentAccount[]>(() =>
        value.accounts?.length ? value.accounts : visibleAccounts(value),
    );
    const [picker, setPicker] = useState<number | null>(null);
    const [slipNote, setSlipNote] = useState(value.slip_note ?? "");
    const [withOrderNo, setWithOrderNo] = useState(value.slip_note_order_no !== false);
    const [errors, setErrors] = useState<Record<number, string>>({});

    // เทียบกับค่าที่บันทึกล่าสุด → แถบบันทึกบอกว่ายังมีของค้าง
    const snapshot = JSON.stringify([methods, credit, rows, slipNote, withOrderNo]);
    const [saved, setSaved] = useState(snapshot);
    const dirty = snapshot !== saved;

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
            // ผู้ให้บริการ QR + ชื่อผู้รับ ตั้งที่การ์ด money/qr-switch.tsx → ส่งค่าล่าสุดกลับไปตามเดิม
            wallet_credit: {
                ...storedCredit,
                min_satang: Math.round(Number(credit.min) * 100),
                max_satang: Math.round(Number(credit.max) * 100),
                presets: credit.presets.split(",").map((n) => Math.round(Number(n.trim()) * 100)),
                bank_fee_bps: Math.round(Number(credit.bank) * 100),
                qr_fee_bps: Math.round(Number(credit.qr) * 100),
                gift_fee_bps: Math.round(Number(credit.gift) * 100),
            },
        };
        start(async () => {
            const r = await saveSetting("payment_info", out);
            toast.result(r, "บันทึกแล้ว");
            if (r.ok) {
                setSaved(snapshot);
                router.refresh();
            }
        });
    }

    return (
        <div className="space-y-5">
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
                <div className="min-w-0 space-y-5">
                    <section aria-labelledby="pay-methods" className={CARD}>
                        <h2 id="pay-methods" className="mb-3 text-base font-semibold">
                            ช่องทางที่เปิดให้ลูกค้าเลือก
                        </h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {METHODS.map(([k, label, hint, Icon]) => (
                                <label
                                    key={k}
                                    className={cn(
                                        "flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition",
                                        methods[k]
                                            ? "border-primary/50 bg-primary/8"
                                            : "border-border hover:border-primary/50",
                                    )}
                                >
                                    <Icon
                                        className={cn(
                                            "size-5 shrink-0",
                                            methods[k] ? "text-primary" : "text-muted-foreground",
                                        )}
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-sm font-medium">{label}</span>
                                        <span className="block text-xs text-muted-foreground">{hint}</span>
                                    </span>
                                    <Switch
                                        label={label}
                                        checked={methods[k]}
                                        onChange={(on) => setMethods((m) => ({ ...m, [k]: on }))}
                                    />
                                </label>
                            ))}
                        </div>
                    </section>

                    <section aria-labelledby="pay-accounts" className={cn(CARD, "flex flex-col gap-3")}>
                        <div>
                            <h2 id="pay-accounts" className="text-base font-semibold">
                                บัญชีรับโอน ({rows.length}/{MAX_ACCOUNTS})
                            </h2>
                            <p className="text-xs text-muted-foreground">บนสุดแสดงก่อน และใช้ตรวจบัญชีผู้รับในสลิปด้วย</p>
                        </div>
                        {rows.map((row, i) => {
                            const meta = BANKS[row.bank];
                            return (
                                <div key={i} className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:p-4">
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
                                                แสดง
                                                <Switch
                                                    label={`แสดงบัญชี ${meta.name}`}
                                                    checked={row.enabled}
                                                    onChange={(enabled) => setRow(i, { enabled })}
                                                />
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
                                                        row.bank === code
                                                            ? "border-primary bg-muted"
                                                            : "border-transparent"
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
                    </section>

                    <section aria-labelledby="pay-limits" className={CARD}>
                        <h2 id="pay-limits" className="text-base font-semibold">
                            วงเงินและค่าธรรมเนียมเติมเครดิต
                        </h2>
                        <p className="mb-3 text-xs text-muted-foreground">
                            ตั้งขั้นต่ำได้ตั้งแต่ 1 บาท ช่องทางที่ผ่าน Omise รับไม่ต่ำกว่า 20 บาทเสมอ
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            {(
                                [
                                    ["min", "ขั้นต่ำ (บาท)"],
                                    ["max", "สูงสุด (บาท)"],
                                    ["qr", "ค่าธรรมเนียม PromptPay (%)"],
                                    ["bank", "ค่าธรรมเนียมโอน (%)"],
                                    ...(methods.wallet_gift ? [["gift", "ค่าธรรมเนียมอั่งเปาในเดโม (%)"] as const] : []),
                                ] as const
                            ).map(([field, label]) => (
                                <label key={field} className="flex flex-col justify-between gap-1.5 text-sm">
                                    {label}
                                    <Input
                                        inputMode="decimal"
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        value={credit[field]}
                                        onChange={(e) => setCredit({ ...credit, [field]: e.target.value })}
                                    />
                                </label>
                            ))}
                            <label className="col-span-2 grid gap-1.5 text-sm">
                                ยอดแนะนำ (บาท คั่นด้วยจุลภาค)
                                <Input
                                    value={credit.presets}
                                    onChange={(e) => setCredit({ ...credit, presets: e.target.value })}
                                />
                            </label>
                        </div>
                    </section>

                    <section aria-labelledby="pay-note" className={cn(CARD, "flex flex-col gap-3")}>
                        <div>
                            <h2 id="pay-note" className="text-base font-semibold">
                                โน้ตกำกับสลิป
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                ลูกค้าเห็นปุ่ม &ldquo;คัดลอกโน้ต&rdquo; ไว้วางในช่องบันทึกตอนโอน เว้นว่าง = ไม่แสดง
                            </p>
                        </div>
                        <Input
                            aria-labelledby="pay-note"
                            value={slipNote}
                            maxLength={200}
                            placeholder="เช่น ซื้อแอปพรีเมียม varinzxify"
                            onChange={(e) => setSlipNote(e.target.value)}
                        />
                        <label className="flex items-center justify-between gap-3 text-sm">
                            ต่อท้ายโน้ตด้วยเลขคำสั่งซื้ออัตโนมัติ
                            <Switch label="ต่อท้ายโน้ตด้วยเลขคำสั่งซื้อ" checked={withOrderNo} onChange={setWithOrderNo} />
                        </label>
                    </section>
                </div>

                <aside aria-labelledby="pay-preview" className={cn(CARD, "flex flex-col gap-3 lg:sticky lg:top-6")}>
                    <div>
                        <h2 id="pay-preview" className="text-base font-semibold">
                            ตัวอย่างที่ลูกค้าเห็น
                        </h2>
                        <p className="text-xs text-muted-foreground">ช่องทางจ่ายค่าสินค้า เปลี่ยนตามที่แก้ทันที</p>
                    </div>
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
                </aside>
            </div>

            {/* แถบบันทึกติดขอบล่าง ไม่ต้องเลื่อนหาปุ่ม */}
            <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 ps-4 shadow-lg">
                <p
                    role="status"
                    className={cn("text-sm", dirty ? "font-medium text-warning" : "text-muted-foreground")}
                >
                    {dirty ? "มีการแก้ไขที่ยังไม่ได้บันทึก" : "บันทึกครบแล้ว"}
                </p>
                <Button type="button" loading={pending} disabled={!dirty} onClick={save}>
                    บันทึก
                </Button>
            </div>
        </div>
    );
}

/** สวิตช์เปิด/ปิด (แบบเดียวกับ channels-editor.tsx) วางใน <label> */
function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
    return (
        <>
            <input
                type="checkbox"
                role="switch"
                aria-label={label}
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="peer sr-only"
            />
            <span
                aria-hidden="true"
                className={cn(
                    "relative h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
                    checked ? "bg-primary" : "bg-muted-foreground/30",
                )}
            >
                <span
                    className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-card shadow transition-all",
                        checked ? "start-[1.375rem]" : "start-0.5",
                    )}
                />
            </span>
        </>
    );
}
