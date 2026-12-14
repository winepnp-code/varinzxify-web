"use client";

import { Copy, History, Lock, Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { loadPremiumReceipts, savePremiumStock } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { FIELD_KINDS, isDateKind, SLOT_NUMBERS, type TemplateField } from "@/lib/premium";
import type { CsvForm } from "@/lib/premium-csv";
import { cn } from "@/lib/utils";

import CsvImport, { type Duplicate } from "./csv-import";

/** 1 ฟอร์ม = 1 ชุด (เช่น 1 บัญชี) · client_key สร้างครั้งเดียว → กดบันทึกซ้ำไม่สร้างหน่วยซ้ำ */
interface Form {
    client_key: string;
    values: Record<string, string>;
    slots: number[];
    pins: Record<string, string>;
}
interface Summary {
    forms: number;
    units: number;
    ready: number;
    draft: number;
    problems: { form_no: number; message: string }[];
    /** รายการซ้ำ: ในชุดที่ส่ง (batch) หรือกับสต๊อกเดิม (stock) ← API findDuplicates */
    duplicates?: Duplicate[];
}

const newKey = () => crypto.randomUUID();
const emptyForm = (): Form => ({ client_key: newKey(), values: {}, slots: [], pins: {} });
const newReceipt = () => ({
    client_key: newKey(),
    // วันนี้ตามเวลาไทย (sv-SE ให้รูปแบบ YYYY-MM-DD)
    received_at: new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" }),
    source: "",
    cost: "",
    note: "",
    customer_note: "",
});

/**
 * เพิ่มสต๊อกหลายฟอร์มในหน้าเดียว → API POST /admin/premium/stock (premium.service.ts saveStock)
 *   รอบรับเข้า → ชุด (ฟอร์ม) → หน่วยรายจอ · ติ๊กจอ 2,3,4,5 = 4 หน่วย · "ไม่มีหมายเลขจอ" = 1 หน่วย
 *   ดูสรุปก่อน (dry_run) แล้วจึงบันทึกทั้งหมด · ช่องบังคับไม่ครบ = บันทึกเป็นร่าง
 */
export default function StockIntake({ variantId, fields }: { variantId: string; fields: TemplateField[] }) {
    const router = useRouter();
    const [receipt, setReceipt] = useState(newReceipt);
    const [forms, setForms] = useState<Form[]>([emptyForm()]);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [copyList, setCopyList] = useState<
        | {
              id: string;
              received_at: string;
              source: string | null;
              forms: { slots: number[]; values: Record<string, string> }[];
          }[]
        | null
    >(null);
    const [pending, start] = useTransition();
    // ยืนยันบันทึกแม้พบรายการซ้ำ (ค่าเริ่มต้น = ไม่ให้บันทึก)
    const [allowDup, setAllowDup] = useState(false);

    const stock = fields.filter((f) => f.audience === "stock");
    const hasSlot = stock.some((f) => f.kind === "slot");
    const perSlotPin = stock.find((f) => f.kind === "pin" && f.per_slot);
    const inputs = stock.filter((f) => f.kind !== "slot");

    const patch = (i: number, fn: (f: Form) => Form) => {
        setSummary(null);
        setForms((fs) => fs.map((f, n) => (n === i ? fn(f) : f)));
    };
    const toggleSlot = (i: number, slot: number) =>
        patch(i, (f) => ({
            ...f,
            slots: f.slots.includes(slot) ? f.slots.filter((s) => s !== slot) : [...f.slots, slot],
        }));

    const payload = (dry: boolean, list: Form[] = forms) => ({
        variant_id: variantId,
        dry_run: dry,
        allow_duplicates: allowDup,
        receipt: {
            client_key: receipt.client_key,
            received_at: receipt.received_at || undefined,
            source: receipt.source || undefined,
            cost_satang: Math.round(Number(receipt.cost || 0) * 100),
            note: receipt.note || undefined,
            customer_note: receipt.customer_note || undefined,
        },
        forms: list.map((f) => ({
            client_key: f.client_key,
            values: Object.fromEntries(Object.entries(f.values).filter(([, v]) => v.trim())),
            slots: hasSlot ? f.slots : [],
            pins: f.slots.length ? Object.fromEntries(f.slots.map((s) => [String(s), f.pins[String(s)] ?? ""])) : {},
        })),
    });

    /** «บันทึกทั้งหมด» → ดูสรุปก่อน (dry_run) แล้วกด «ยืนยันบันทึก» ในหน้าสรุป */
    function preview() {
        start(async () => {
            const res = await savePremiumStock(payload(true));
            if (!res.ok) return void toast.error(res.message);
            setAllowDup(false);
            setSummary((res.data as unknown as { summary: Summary }).summary);
        });
    }

    /** ตรวจซ้ำของฟอร์มจาก CSV ก่อนใส่ลงหน้า (ใช้ dry_run เดียวกัน) */
    async function checkCsv(list: CsvForm[]) {
        const res = await savePremiumStock(payload(true, list));
        return res.ok ? ((res.data as unknown as { summary: Summary }).summary.duplicates ?? []) : null;
    }

    /** ใส่ฟอร์มจาก CSV: หน้ายังว่าง = แทนที่ · มีข้อมูลแล้ว = ต่อท้าย */
    function applyCsv(list: CsvForm[]) {
        setSummary(null);
        setForms((fs) => {
            const blank = fs.every((f) => !f.slots.length && !Object.values(f.values).some((v) => v.trim()));
            return blank ? list : [...fs, ...list];
        });
    }

    function saveAll() {
        start(async () => {
            const res = await savePremiumStock(payload(false));
            if (!res.ok) return void toast.error(res.message);
            const saved = (
                res.data as unknown as {
                    saved: { units_created: number; ready: number; draft: number; sets_existing: number };
                }
            ).saved;
            toast.success(
                saved.units_created
                    ? `บันทึกแล้ว ${saved.units_created} จอ (ว่าง พร้อมขาย ${saved.ready} · ร่าง ${saved.draft})`
                    : "ข้อมูลนี้บันทึกไว้แล้ว ไม่ได้สร้างซ้ำ",
            );
            setSummary(null);
            setReceipt(newReceipt());
            setForms([emptyForm()]);
            router.refresh();
        });
    }

    async function removeForm(i: number) {
        const f = forms[i]!;
        const filled = Object.values(f.values).some((v) => v.trim()) || f.slots.length;
        if (
            filled &&
            !(await confirm({ title: `ลบฟอร์ม ${i + 1}?`, description: "ข้อมูลที่กรอกในฟอร์มนี้จะหายไป", danger: true }))
        )
            return;
        setSummary(null);
        setForms((fs) => (fs.length > 1 ? fs.filter((_, n) => n !== i) : [emptyForm()]));
    }

    // คัดลอกฟอร์ม: ได้โครง (จอ + ช่องที่ไม่ใช่ความลับ) · ไม่คัดลอกรหัสผ่าน PIN โค้ด ลิงก์
    const copyForm = (i: number) => {
        const f = forms[i]!;
        const values = Object.fromEntries(
            Object.entries(f.values).filter(([k]) => {
                const field = stock.find((x) => x.key === k);
                return field && !FIELD_KINDS[field.kind].secret;
            }),
        );
        setSummary(null);
        setForms((fs) => [
            ...fs.slice(0, i + 1),
            { client_key: newKey(), values, slots: [...f.slots], pins: {} },
            ...fs.slice(i + 1),
        ]);
    };

    function openReceipts() {
        start(async () => {
            const res = await loadPremiumReceipts(variantId);
            if (!res.ok) return void toast.error(res.message);
            setCopyList(res.data as NonNullable<typeof copyList>);
        });
    }

    return (
        <div className="flex flex-col gap-4">
            <section className="grid gap-3 rounded-2xl border border-border bg-card shadow-sm p-4 sm:grid-cols-3">
                <h3 className="font-medium sm:col-span-3">รอบรับเข้า</h3>
                <label className="flex flex-col gap-1 text-sm">
                    วันที่รับเข้า
                    <Input
                        type="date"
                        value={receipt.received_at}
                        onChange={(e) => setReceipt({ ...receipt, received_at: e.target.value })}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    ได้มาจาก
                    <Input
                        value={receipt.source}
                        maxLength={120}
                        placeholder="เช่น ร้านส่ง A"
                        onChange={(e) => setReceipt({ ...receipt, source: e.target.value })}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    ต้นทุนทั้งรอบ (บาท)
                    <Input
                        type="number"
                        min={0}
                        value={receipt.cost}
                        onChange={(e) => setReceipt({ ...receipt, cost: e.target.value })}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm sm:col-span-3">
                    ข้อความถึงลูกค้า (แสดงในการ์ดส่งมอบทุกหน่วยของรอบนี้)
                    <Input
                        value={receipt.customer_note}
                        maxLength={1000}
                        onChange={(e) => setReceipt({ ...receipt, customer_note: e.target.value })}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm sm:col-span-3">
                    บันทึกภายใน (ลูกค้าไม่เห็น)
                    <Input
                        value={receipt.note}
                        maxLength={1000}
                        onChange={(e) => setReceipt({ ...receipt, note: e.target.value })}
                    />
                </label>
                <Button size="sm" variant="ghost" className="w-fit" onClick={openReceipts} disabled={pending}>
                    <History aria-hidden="true" /> คัดลอกจากรอบก่อน
                </Button>
            </section>

            {forms.map((f, i) => (
                <section key={f.client_key} className="flex flex-col gap-3 rounded-2xl border border-border bg-card shadow-sm p-4">
                    <div className="flex items-center gap-2">
                        <h3 className="font-medium">ฟอร์ม {i + 1}</h3>
                        <span className="text-xs text-muted-foreground">
                            {hasSlot && f.slots.length ? `${f.slots.length} จอ = ${f.slots.length} หน่วย` : "1 หน่วย"}
                        </span>
                        <span className="ms-auto" />
                        <Button size="sm" variant="ghost" onClick={() => copyForm(i)}>
                            <Copy aria-hidden="true" /> คัดลอกฟอร์ม
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive"
                            aria-label={`ลบฟอร์ม ${i + 1}`}
                            onClick={() => void removeForm(i)}
                        >
                            <Trash2 aria-hidden="true" /> ลบฟอร์ม
                        </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {inputs
                            // PIN แยกตามจอ: กรอกที่แถวจอด้านล่าง (ยกเว้นไม่มีหมายเลขจอ)
                            .filter((x) => !(x === perSlotPin && f.slots.length))
                            .map((x) => (
                                <label key={x.key} className="flex flex-col gap-1 text-sm">
                                    <span>
                                        {x.label}
                                        {x.required && <span className="text-destructive"> *</span>}
                                        {FIELD_KINDS[x.kind].secret && (
                                            <Lock className="ms-1 inline size-3.5 text-muted-foreground" aria-label="ค่าความลับ" />
                                        )}
                                    </span>
                                    <Input
                                        type={
                                            isDateKind(x.kind)
                                                ? "datetime-local"
                                                : x.kind === "email"
                                                  ? "email"
                                                  : x.kind === "password" ? "password" : "text"
                                        }
                                        autoComplete="off"
                                        value={f.values[x.key] ?? ""}
                                        onChange={(e) =>
                                            patch(i, (s) => ({
                                                ...s,
                                                values: { ...s.values, [x.key]: e.target.value },
                                            }))
                                        }
                                    />
                                </label>
                            ))}
                    </div>
                    {hasSlot && (
                        <fieldset className="flex flex-col gap-2">
                            <legend className="mb-1 text-sm">เลือกจอ (1 จอ = 1 หน่วยขาย)</legend>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    aria-pressed={!f.slots.length}
                                    onClick={() => patch(i, (s) => ({ ...s, slots: [] }))}
                                    className={cn(
                                        "rounded-full border px-3 py-1 text-sm",
                                        !f.slots.length
                                            ? "border-primary bg-primary text-primary-foreground"
                                            : "border-border",
                                    )}
                                >
                                    – ไม่มีหมายเลขจอ
                                </button>
                                {SLOT_NUMBERS.map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        aria-pressed={f.slots.includes(n)}
                                        onClick={() => toggleSlot(i, n)}
                                        className={cn(
                                            "size-9 rounded-full border text-sm",
                                            f.slots.includes(n)
                                                ? "border-primary bg-primary text-primary-foreground"
                                                : "border-border",
                                        )}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                            {perSlotPin && f.slots.length > 0 && (
                                <div className="grid gap-2 sm:grid-cols-3">
                                    {[...f.slots]
                                        .sort((a, b) => a - b)
                                        .map((n) => (
                                            <label key={n} className="flex flex-col gap-1 text-sm">
                                                {perSlotPin.label} จอ {n}
                                                {perSlotPin.required && <span className="text-destructive"> *</span>}
                                                <Input
                                                    autoComplete="off"
                                                    value={f.pins[String(n)] ?? ""}
                                                    onChange={(e) =>
                                                        patch(i, (s) => ({
                                                            ...s,
                                                            pins: { ...s.pins, [String(n)]: e.target.value },
                                                        }))
                                                    }
                                                />
                                            </label>
                                        ))}
                                </div>
                            )}
                        </fieldset>
                    )}
                </section>
            ))}

            <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur">
                <Button
                    size="sm"
                    variant="soft"
                    onClick={() => {
                        setSummary(null);
                        setForms((fs) => [...fs, emptyForm()]);
                    }}
                >
                    <Plus aria-hidden="true" /> เพิ่มฟอร์ม
                </Button>
                <CsvImport fields={fields} onApply={applyCsv} check={checkCsv} />
                <span className="ms-auto" />
                <Button size="sm" loading={pending} onClick={preview}>
                    {pending ? null : <Save aria-hidden="true" />}
                    บันทึกทั้งหมด ({forms.length} ฟอร์ม)
                </Button>
            </div>

            <Modal
                open={summary !== null}
                onOpenChange={(o) => !o && setSummary(null)}
                title="สรุปก่อนบันทึก"
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setSummary(null)}>
                            กลับไปแก้
                        </Button>
                        <Button
                            loading={pending}
                            disabled={Boolean(summary?.duplicates?.length) && !allowDup}
                            onClick={saveAll}
                        >
                            ยืนยันบันทึก
                        </Button>
                    </>
                }
            >
                {summary && (
                    <div className="flex flex-col gap-3 text-sm">
                        <p>
                            {summary.forms} ฟอร์ม → <b>{summary.units} จอ</b> · ว่าง พร้อมขาย{" "}
                            <b className="text-success">{summary.ready}</b> · ร่าง{" "}
                            <b className="text-warning">{summary.draft}</b>
                        </p>
                        {summary.problems.length > 0 && (
                            <ul className="flex flex-col gap-1 rounded-lg bg-pastel-peach p-3">
                                {summary.problems.map((p, n) => (
                                    <li key={n}>
                                        ฟอร์ม {p.form_no}: {p.message}
                                    </li>
                                ))}
                            </ul>
                        )}
                        {(summary.duplicates?.length ?? 0) > 0 && (
                            <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3">
                                <p className="font-medium text-destructive">
                                    พบรายการซ้ำ {summary.duplicates!.length} รายการ
                                </p>
                                <ul className="flex flex-col gap-1">
                                    {summary.duplicates!.map((d, n) => (
                                        <li key={n}>
                                            ฟอร์ม {d.form_no} · {d.slot ? `จอ ${d.slot}` : "ไม่มีหมายเลขจอ"} · {d.label}{" "}
                                            {d.value} — {d.where === "stock" ? "มีอยู่ในสต๊อกแล้ว" : "ซ้ำกับฟอร์มอื่นในรอบนี้"}
                                        </li>
                                    ))}
                                </ul>
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        className="size-4 accent-primary"
                                        checked={allowDup}
                                        onChange={(e) => setAllowDup(e.target.checked)}
                                    />
                                    ฉันตรวจแล้ว ยืนยันบันทึกแม้ซ้ำ
                                </label>
                            </div>
                        )}
                        <p className="text-muted-foreground">
                            หน่วยที่ข้อมูลไม่ครบจะบันทึกเป็น "ร่าง" ยังไม่ขาย แก้ภายหลังได้ที่แท็บรายการสต๊อก
                        </p>
                    </div>
                )}
            </Modal>

            <Modal
                open={copyList !== null}
                onOpenChange={(o) => !o && setCopyList(null)}
                title="คัดลอกจากรอบรับเข้าก่อนหน้า"
                description="ได้เฉพาะโครง (จอ อีเมล ข้อความ) ไม่คัดลอกรหัสผ่าน PIN โค้ด หรือลิงก์"
            >
                <ul className="flex max-h-96 flex-col gap-2 overflow-auto">
                    {copyList?.length === 0 && <li className="text-sm text-muted-foreground">ยังไม่มีรอบรับเข้า</li>}
                    {copyList?.map((r) => (
                        <li key={r.id}>
                            <button
                                type="button"
                                className="w-full rounded-lg border border-border p-3 text-left text-sm hover:bg-muted"
                                onClick={() => {
                                    setReceipt({ ...newReceipt(), source: r.source ?? "" });
                                    setForms(
                                        r.forms.map((f) => ({
                                            client_key: newKey(),
                                            values: f.values,
                                            slots: f.slots ?? [],
                                            pins: {},
                                        })),
                                    );
                                    setSummary(null);
                                    setCopyList(null);
                                }}
                            >
                                {new Date(r.received_at).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok" })} ·{" "}
                                {r.source || "ไม่ระบุที่มา"} · {r.forms.length} ฟอร์ม
                            </button>
                        </li>
                    ))}
                </ul>
            </Modal>
        </div>
    );
}
