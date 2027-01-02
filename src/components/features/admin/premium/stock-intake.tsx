"use client";

import { History, Minus, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { loadPremiumReceipts, savePremiumStock } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, Modal, toast } from "@/components/ui/overlay";
import { isDateKind, SLOT_NUMBERS, type TemplateField } from "@/lib/premium";
import type { CsvForm } from "@/lib/premium-csv";
import { defaultTemplate, type StockPackage, type StockTemplate } from "@/lib/stock-packages";
import { cn } from "@/lib/utils";

import CsvImport, { type Duplicate } from "./csv-import";
import RuleNote, { type RuleForm } from "./rule-note";

/** 1 ฟอร์ม = 1 ชุด (เช่น 1 บัญชี) · client_key สร้างครั้งเดียว → กดบันทึกซ้ำไม่สร้างหน่วยซ้ำ */
interface Form {
    client_key: string;
    variant_id: string;
    values: Record<string, string>;
    slots: number[];
    /** กด «-» = ไม่ระบุจอ (1 ชิ้น) · ใช้คู่กับหมายเลขไม่ได้ */
    no_slot: boolean;
    /** true = พินแยกตามจอ (pins) · false = พินเดียวใช้ทุกจอ (values) */
    split_pins: boolean;
    pins: Record<string, string>;
    note: string;
    /** ค่าที่เติมให้จากรอบก่อน (ใช้ดูว่าแอดมินกรอกเองหรือยัง) */
    remembered?: Record<string, string>;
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
interface Receipt {
    id: string;
    received_at: string;
    source: string | null;
    forms: { slots: number[]; note?: string; values: Record<string, string> }[];
}

const MAX_FORMS = 50; // API รับได้ครั้งละ 50 ฟอร์ม (stockSaveInput)
const DAY = 86_400_000;
const newKey = () => crypto.randomUUID();
const emptyForm = (variant_id: string): Form => ({
    client_key: newKey(),
    variant_id,
    values: {},
    slots: [],
    no_slot: false,
    split_pins: false,
    pins: {},
    note: "",
});
const newReceipt = () => ({
    // วันนี้ตามเวลาไทย (sv-SE ให้รูปแบบ YYYY-MM-DD)
    received_at: new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" }),
    source: "",
    cost: "",
    note: "",
    customer_note: "",
});
/** ยังไม่ได้กรอกบัญชี/ลิงก์ (ค่าที่จำมาจากรอบก่อน เช่น วันหมดอายุ จอ หมายเหตุ ไม่นับ) */
const isBlank = (f: Form) => !Object.entries(f.values).some(([k, v]) => v.trim() && v !== f.remembered?.[k]);

/**
 * จำค่าจากรอบก่อนต่อแพ็กเกจในเครื่องนี้ (localStorage): วันหมดอายุ จอที่ติ๊ก กฎการใช้งาน
 * กฎที่เลือกจากคลังจำเป็น id → รอบหน้าได้ข้อความล่าสุดของกฎนั้น (กฎถูกลบ/ปิด = กลับไปใช้กฎของแพ็กเกจ)
 * ไม่จำอีเมล รหัสผ่าน พิน ลิงก์ หรือโค้ด
 */
const memoryKey = (variantId: string) => `vz-stock-last:${variantId}`;
function remember(f: Form, expiryKey: string | undefined, rules: RuleForm[]) {
    const expiry = expiryKey && f.values[expiryKey];
    const rule_id = rules.find((r) => r.body.trim() === f.note.trim())?.id;
    const data = { slots: f.slots, no_slot: f.no_slot, note: f.note, rule_id, values: expiry ? { [expiryKey]: expiry } : {} };
    try {
        localStorage.setItem(memoryKey(f.variant_id), JSON.stringify(data));
    } catch {
        // เบราว์เซอร์ปิดการจำไว้ → รอบหน้ากรอกใหม่เอง
    }
}
/**
 * เติมค่าจากรอบก่อนลงในฟอร์มที่ยังว่าง · วันหมดอายุที่ผ่านไปแล้วไม่เติม
 * คง client_key เดิม: ถ้าเปลี่ยน React จะสร้างช่องกรอกใหม่ ทำให้ข้อความที่เพิ่งพิมพ์หาย
 */
function fillLast(form: Form, rules: RuleForm[]): Form {
    const variantId = form.variant_id;
    try {
        const last = JSON.parse(localStorage.getItem(memoryKey(variantId)) ?? "null") as (Partial<Form> & { rule_id?: string }) | null;
        if (!last) return form;
        const values = Object.fromEntries(
            Object.entries(last.values ?? {}).filter(([, v]) => new Date(`${v}:00+07:00`).getTime() > Date.now()),
        );
        return {
            ...form,
            values,
            remembered: values,
            slots: last.slots ?? [],
            no_slot: last.no_slot ?? false,
            note: last.rule_id ? (rules.find((r) => r.id === last.rule_id)?.body ?? "") : (last.note ?? ""),
        };
    } catch {
        return form;
    }
}

/** ช่องบัญชี/ลิงก์/โค้ด (อยู่แถวแรก ก่อนเลขจอ) */
const isAccount = (x: TemplateField) => ["email", "password", "invite_link", "code"].includes(x.kind);

/** ช่องของแพ็กเกจที่ฟอร์มนี้เลือก */
function layout(pack: StockPackage | undefined) {
    const stock = (pack?.fields ?? []).filter((x) => x.audience === "stock");
    return {
        hasSlot: stock.some((x) => x.kind === "slot"),
        slotPin: stock.find((x) => x.kind === "pin" && x.per_slot),
        expiry: stock.find((x) => x.kind === "expires_at"),
        inputs: stock.filter((x) => x.kind !== "slot"),
    };
}

/**
 * ลงสต๊อกหลายฟอร์มในหน้าเดียว → API POST /admin/premium/stock (premium.service.ts saveStock)
 *   แพ็กเกจที่ยังไม่เคยเลือกแบบฟอร์ม → ขึ้นช่องอีเมล/รหัสผ่าน/จอ/พิน/วันหมดอายุให้เลย API จำแบบให้ตอนบันทึกครั้งแรก
 *   ข้อมูลเรียบร้อย = กดบันทึกแล้วเสร็จเลย · มีรายการซ้ำ/ข้อมูลไม่ครบ/หมดอายุเร็ว = ขึ้นสรุปให้ตรวจก่อน
 *   ติ๊กจอ 1–10 = 10 ชิ้น ขายเรียงตามเลข · «-» = 1 ชิ้นไม่ระบุจอ
 *   «+» คัดลอกฟอร์มล่าสุดทั้งหมด แก้แค่อีเมล/รหัสผ่านแล้วบันทึกได้เลย · «−» ลบฟอร์มล่าสุด
 *   รอบหน้าจำวันหมดอายุ จอ และกฎให้ กรอกแค่อีเมลกับรหัสผ่าน
 *   ฟอร์มต่างแพ็กเกจกันได้ (สินค้าเดียวกัน) → แยกบันทึกทีละแพ็กเกจ แพ็กเกจที่พลาดยังอยู่ให้กดใหม่
 *   ใช้ที่ app/admin/products/[id]/stock/add และ app/admin/premium?tab=stock
 */
export default function StockIntake({
    packages: saved,
    variantId,
    productId,
    templates,
    rules,
    canManage,
    doneHref,
}: {
    packages: StockPackage[];
    /** แพ็กเกจที่เปิดเข้ามา = ค่าเริ่มต้นของฟอร์ม */
    variantId: string;
    productId: string;
    templates: StockTemplate[];
    /** ชุดกฎการใช้งานที่เปิดใช้ (ตั้งที่ /admin/premium?tab=rules) */
    rules: RuleForm[];
    /** มีสิทธิ์จัดการสินค้า → เลือกชนิดข้อมูล/บันทึกชุดกฎได้ */
    canManage: boolean;
    /** หน้าตารางสต๊อก: บันทึกครบแล้วพาไปดูของที่เพิ่งลง · ไม่ใส่ = อยู่หน้าเดิม */
    doneHref?: string;
}) {
    const router = useRouter();
    const [receipt, setReceipt] = useState(newReceipt);
    // กุญแจรอบรับเข้าต่อแพ็กเกจ: กดบันทึกซ้ำหลังเน็ตหลุดไม่สร้างรอบซ้ำ
    const [receiptKeys, setReceiptKeys] = useState<Record<string, string>>({});
    const [forms, setForms] = useState<Form[]>(() => [emptyForm(variantId)]);
    const [summary, setSummary] = useState<(Summary & { expiring: number[] }) | null>(null);
    const [copyList, setCopyList] = useState<Receipt[] | null>(null);
    const [pending, start] = useTransition();
    // ยืนยันบันทึกแม้พบรายการซ้ำ (ค่าเริ่มต้น = ไม่ให้บันทึก)
    const [allowDup, setAllowDup] = useState(false);

    // เปลี่ยนแพ็กเกจจากแถบด้านบน: ฟอร์มที่ยังว่างเปลี่ยนตาม · ฟอร์มที่กรอกแล้วคงเดิม
    const [current, setCurrent] = useState(variantId);
    if (current !== variantId) {
        setCurrent(variantId);
        setForms((fs) => fs.map((f) => (isBlank(f) ? fillLast({ ...emptyForm(variantId), client_key: f.client_key }, rules) : f)));
    }
    // เปิดหน้าครั้งแรก: เติมค่าจากรอบก่อน (localStorage มีเฉพาะในเบราว์เซอร์ จึงทำหลังหน้าขึ้นแล้ว)
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setForms((fs) => {
            const filled = fs.map((f) => (isBlank(f) ? fillLast(f, rules) : f));
            return filled.some((f, i) => f !== fs[i]) ? filled : fs;
        });
    }, []);

    // แบบฟอร์มที่เลือกให้แพ็กเกจที่ยังไม่มีแม่แบบ (ไม่ได้เลือก = แบบอีเมล + รหัสผ่าน + จอ)
    const [picked, setPicked] = useState<Record<string, string>>({});
    const newTemplate = (p: StockPackage) =>
        p.fields || !canManage || p.delivery_mode !== "inventory"
            ? undefined
            : (templates.find((t) => t.id === picked[p.id]) ?? defaultTemplate(templates));
    const packages = saved.map((p) => ({ ...p, fields: p.fields ?? newTemplate(p)?.fields ?? null, isNew: !p.fields }));

    const packOf = (f: Form) => packages.find((p) => p.id === f.variant_id);
    const unitsOf = (f: Form) => (layout(packOf(f)).hasSlot ? f.slots.length || (f.no_slot ? 1 : 0) : 1);
    const total = forms.reduce((n, f) => n + (packOf(f)?.fields ? unitsOf(f) : 0), 0);
    const mainFields = packages.find((p) => p.id === variantId)?.fields ?? null;

    const patch = (i: number, change: Partial<Form>) =>
        setForms((fs) => fs.map((f, n) => (n === i ? { ...f, ...change } : f)));
    const setValue = (i: number, key: string, value: string) =>
        setForms((fs) => fs.map((f, n) => (n === i ? { ...f, values: { ...f.values, [key]: value } } : f)));
    const toggleSlot = (i: number, slot: number) => {
        const { slots } = forms[i]!;
        patch(i, { no_slot: false, slots: slots.includes(slot) ? slots.filter((s) => s !== slot) : [...slots, slot] });
    };

    /** ฟอร์มในหน้า → รูปแบบที่ API รับ (ส่งเฉพาะช่องของแพ็กเกจนั้น) */
    function toApi(f: Form) {
        const { hasSlot, slotPin, inputs } = layout(packOf(f));
        const slots = hasSlot ? f.slots : [];
        const perSlot = slotPin && slots.length ? slotPin.key : null;
        return {
            client_key: f.client_key,
            values: Object.fromEntries(
                inputs.filter((x) => x.key !== perSlot && f.values[x.key]?.trim()).map((x) => [x.key, f.values[x.key]!]),
            ),
            slots,
            pins: perSlot
                ? Object.fromEntries(
                      slots.map((s) => [String(s), (f.split_pins ? f.pins[String(s)] : f.values[perSlot]) ?? ""]),
                  )
                : {},
            note: f.note.trim() || undefined,
        };
    }

    const payload = (variant: string, list: Form[], dry: boolean, costSatang = 0, key = newKey()) => ({
        variant_id: variant,
        // ส่งเฉพาะแพ็กเกจที่ยังไม่มีแม่แบบ → API ตั้งให้ตอนบันทึก
        form_template_id: saved.filter((p) => p.id === variant).map(newTemplate)[0]?.id,
        dry_run: dry,
        allow_duplicates: allowDup,
        receipt: {
            client_key: key,
            received_at: receipt.received_at || undefined,
            source: receipt.source || undefined,
            cost_satang: costSatang,
            note: receipt.note || undefined,
            customer_note: receipt.customer_note || undefined,
        },
        forms: list.map(toApi),
    });

    /** จัดกลุ่มตามแพ็กเกจ (API รับทีละแพ็กเกจ) */
    const groups = () => [...new Set(forms.map((f) => f.variant_id))].map((id) => ({ id, list: forms.filter((f) => f.variant_id === id) }));

    /** สิ่งที่ต้องแก้ก่อนบันทึก (คืนข้อความแรกที่เจอ) */
    function invalid() {
        for (const [i, f] of forms.entries()) {
            const pack = packOf(f);
            if (!pack?.fields) return `ฟอร์มที่ ${i + 1}: ตัวเลือกนี้ยังลงสต๊อกไม่ได้ ดูข้อความในฟอร์ม`;
            if (isBlank(f)) return `ฟอร์มที่ ${i + 1}: ยังไม่ได้กรอกข้อมูล`;
            if (!unitsOf(f)) return `ฟอร์มที่ ${i + 1}: เลือกจอ/ที่ อย่างน้อย 1 ช่อง หรือกด «-» ถ้าไม่ระบุจอ`;
        }
        return groups().some((g) => g.list.length > MAX_FORMS) ? `บันทึกได้ครั้งละไม่เกิน ${MAX_FORMS} ฟอร์ม` : null;
    }

    /** หมดอายุก่อนครบจำนวนวันที่ขาย → ยังขายตามคิว แล้วแจ้งเจ้าของเมื่อขายออก จึงเตือนก่อนบันทึก */
    function expiresTooSoon(f: Form) {
        const pack = packOf(f);
        const key = layout(pack).expiry?.key;
        const value = key && f.values[key];
        return Boolean(value) && new Date(`${value}:00+07:00`).getTime() < Date.now() + (pack?.duration_days ?? 0) * DAY;
    }

    /** «บันทึก» → ให้ API ตรวจก่อน (dry_run) · เรียบร้อย = บันทึกเลย · มีจุดต้องดู = เปิดหน้าสรุปให้ยืนยัน */
    function preview() {
        const problem = invalid();
        if (problem) return void toast.error(problem);
        start(async () => {
            const all: Summary & { expiring: number[] } = {
                forms: forms.length, units: 0, ready: 0, draft: 0, problems: [], duplicates: [],
                expiring: forms.flatMap((f, i) => (expiresTooSoon(f) ? [i + 1] : [])),
            };
            for (const g of groups()) {
                const res = await savePremiumStock(payload(g.id, g.list, true));
                if (!res.ok) return void toast.error(res.message);
                const s = (res.data as unknown as { summary: Summary }).summary;
                // เลขฟอร์มจาก API นับในกลุ่ม → แปลงเป็นเลขฟอร์มบนหน้าจอ
                const onPage = <T extends { form_no: number }>(x: T) => ({
                    ...x,
                    form_no: forms.indexOf(g.list[x.form_no - 1]!) + 1,
                });
                all.units += s.units;
                all.ready += s.ready;
                all.draft += s.draft;
                all.problems.push(...s.problems.map(onPage));
                all.duplicates!.push(...(s.duplicates ?? []).map(onPage));
            }
            setAllowDup(false);
            if (all.draft || all.problems.length || all.duplicates!.length || all.expiring.length) setSummary(all);
            else saveAll();
        });
    }

    function saveAll() {
        start(async () => {
            const list = groups();
            // ต้นทุนทั้งรอบแบ่งตามจำนวนชิ้น (เศษอยู่กลุ่มสุดท้าย)
            const cost = Math.round(Number(receipt.cost || 0) * 100);
            const sizes = list.map((g) => g.list.reduce((n, f) => n + unitsOf(f), 0));
            const shares = sizes.map((n) => Math.floor((cost * n) / (total || 1)));
            shares[shares.length - 1]! += cost - shares.reduce((a, b) => a + b, 0);
            const keys = Object.fromEntries(list.map((g) => [g.id, receiptKeys[g.id] ?? newKey()]));
            setReceiptKeys(keys);

            const done: string[] = [];
            const count = { created: 0, ready: 0, draft: 0 };
            let failedCost = 0;
            let error = "";
            for (const [n, g] of list.entries()) {
                const res = await savePremiumStock(payload(g.id, g.list, false, shares[n]!, keys[g.id]));
                if (!res.ok) {
                    error = res.message;
                    failedCost += shares[n]!;
                    continue;
                }
                const { saved } = res.data as unknown as { saved: { units_created: number; ready: number; draft: number } };
                done.push(g.id);
                const last = g.list[g.list.length - 1]!;
                remember(last, layout(packOf(last)).expiry?.key, rules);
                count.created += saved.units_created;
                count.ready += saved.ready;
                count.draft += saved.draft;
            }
            setSummary(null);
            if (done.length) {
                toast.success(
                    count.created
                        ? `บันทึกแล้ว ${count.created} ชิ้น (พร้อมขาย ${count.ready} · ข้อมูลไม่ครบ ${count.draft})`
                        : "ข้อมูลนี้บันทึกไว้แล้ว ไม่ได้สร้างซ้ำ",
                );
                router.refresh();
            }
            const left = forms.filter((f) => !done.includes(f.variant_id));
            if (error) {
                toast.error(error, { description: "ฟอร์มที่ยังไม่บันทึกอยู่ในหน้านี้ กดบันทึกใหม่ได้" });
                setForms(left);
                setReceipt((r) => ({ ...r, cost: failedCost ? String(failedCost / 100) : "" }));
                return;
            }
            setReceiptKeys({});
            setReceipt(newReceipt());
            setForms([fillLast(emptyForm(variantId), rules)]);
            if (doneHref) router.push(`${doneHref}?variant=${done.includes(variantId) ? variantId : done[0]}&new=1`);
        });
    }

    /** «+» คัดลอกฟอร์มล่าสุดทั้งหมด (รวมรหัสผ่าน พิน วันหมดอายุ จอที่ติ๊ก หมายเหตุ) */
    const addForm = () =>
        setForms((fs) => {
            const last = fs[fs.length - 1]!;
            return [
                ...fs,
                { ...last, client_key: newKey(), values: { ...last.values }, slots: [...last.slots], pins: { ...last.pins } },
            ];
        });

    async function removeForm(i: number) {
        const f = forms[i]!;
        if (
            !isBlank(f) &&
            !(await confirm({ title: `ลบฟอร์มที่ ${i + 1}?`, description: "ข้อมูลที่กรอกในฟอร์มนี้จะหายไป", danger: true }))
        )
            return;
        setForms((fs) => fs.filter((x) => x !== f));
    }

    const fromCsv = (list: CsvForm[]): Form[] =>
        list.map((f) => ({
            ...emptyForm(variantId),
            ...f,
            no_slot: !f.slots.length,
            split_pins: Object.keys(f.pins).length > 0,
        }));

    /** ตรวจซ้ำของฟอร์มจาก CSV ก่อนใส่ลงหน้า (ใช้ dry_run เดียวกัน) */
    async function checkCsv(list: CsvForm[]) {
        const res = await savePremiumStock(payload(variantId, fromCsv(list), true));
        return res.ok ? ((res.data as unknown as { summary: Summary }).summary.duplicates ?? []) : null;
    }

    /** ใส่ฟอร์มจาก CSV: หน้ายังว่าง = แทนที่ · มีข้อมูลแล้ว = ต่อท้าย */
    const applyCsv = (list: CsvForm[]) =>
        setForms((fs) => (fs.every(isBlank) ? fromCsv(list) : [...fs, ...fromCsv(list)]));

    function openReceipts() {
        start(async () => {
            const res = await loadPremiumReceipts(variantId);
            if (!res.ok) return void toast.error(res.message);
            setCopyList(res.data as unknown as Receipt[]);
        });
    }

    /** ช่องกรอก 1 ช่องตามชนิดของแม่แบบ */
    const field = (f: Form, i: number, x: TemplateField) => (
        <label key={x.key} className="flex flex-col gap-1.5 text-sm">
            <span>
                {x.label}
                {x.required && <span className="text-destructive"> *</span>}
            </span>
            {x.kind === "expires_at" ? (
                // เลือกแค่วัน = หมดเวลา 23:59 ของวันนั้น
                <Input
                    type="date"
                    value={(f.values[x.key] ?? "").slice(0, 10)}
                    onChange={(e) => setValue(i, x.key, e.target.value && `${e.target.value}T23:59`)}
                />
            ) : (
                <Input
                    type={isDateKind(x.kind) ? "datetime-local" : x.kind === "email" ? "email" : "text"}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={x.label}
                    value={f.values[x.key] ?? ""}
                    onChange={(e) => setValue(i, x.key, e.target.value)}
                />
            )}
        </label>
    );

    return (
        // data-stock-filled: บอก package-select.tsx ว่ามีข้อมูลค้าง ให้ถามก่อนเปลี่ยนแพ็กเกจ
        <div className="flex flex-col gap-4" data-stock-filled={forms.some((f) => !isBlank(f)) || undefined}>
            {forms.map((f, i) => {
                const pack = packOf(f);
                const { hasSlot, slotPin, inputs } = layout(pack);
                const splitting = Boolean(slotPin && f.split_pins && f.slots.length);
                return (
                    <section
                        key={f.client_key}
                        aria-label={`ฟอร์มที่ ${i + 1}`}
                        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
                    >
                        <div className="flex items-center gap-2">
                            <h3 className="font-semibold">ฟอร์มที่ : {i + 1}</h3>
                            {pack?.fields && (
                                <span className="text-sm text-muted-foreground">= {unitsOf(f)} ชิ้น</span>
                            )}
                            {forms.length > 1 && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="ms-auto text-destructive"
                                    aria-label={`ลบฟอร์มที่ ${i + 1}`}
                                    onClick={() => void removeForm(i)}
                                >
                                    <Trash2 aria-hidden="true" /> ลบ
                                </Button>
                            )}
                        </div>

                        {/* แถวละ 3 ช่อง: ประเภทสตรีม · อีเมล · รหัสผ่าน / จอ · พิน · วันหมดอายุ (มือถือเรียงลงทีละช่อง) */}
                        <div className="grid gap-4 md:grid-cols-3">
                            <label className="flex flex-col gap-1.5 text-sm">
                                ประเภทสตรีม
                                <select
                                    value={f.variant_id}
                                    onChange={(e) => patch(i, { variant_id: e.target.value })}
                                    className="h-12 w-full rounded-md border border-input bg-card px-3 text-base md:text-[15px]"
                                >
                                    {packages.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {pack?.fields && (
                                <>
                                    {inputs.filter(isAccount).map((x) => field(f, i, x))}
                                    {hasSlot && (
                                        <SlotPicker
                                            slots={f.slots}
                                            noSlot={f.no_slot}
                                            onToggle={(n) => toggleSlot(i, n)}
                                            onAll={(all) => patch(i, { no_slot: false, slots: all ? [...SLOT_NUMBERS] : [] })}
                                            onNoSlot={() => patch(i, { no_slot: !f.no_slot, slots: [] })}
                                        />
                                    )}
                                    {inputs
                                        .filter((x) => !isAccount(x))
                                        .map((x) =>
                                            x !== slotPin ? (
                                                field(f, i, x)
                                            ) : (
                                                <div key={x.key} className="flex flex-col gap-2">
                                                    {splitting ? (
                                                        <div className="grid grid-cols-2 gap-2">
                                                            {[...f.slots]
                                                                .sort((a, b) => a - b)
                                                                .map((n) => (
                                                                    <label key={n} className="flex flex-col gap-1 text-sm">
                                                                        {x.label} จอ {n}
                                                                        <Input
                                                                            autoComplete="off"
                                                                            value={f.pins[String(n)] ?? ""}
                                                                            onChange={(e) =>
                                                                                patch(i, { pins: { ...f.pins, [String(n)]: e.target.value } })
                                                                            }
                                                                        />
                                                                    </label>
                                                                ))}
                                                        </div>
                                                    ) : (
                                                        field(f, i, x)
                                                    )}
                                                    {f.slots.length > 1 && (
                                                        <label className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
                                                            <input
                                                                type="checkbox"
                                                                className="size-4 accent-primary"
                                                                checked={f.split_pins}
                                                                onChange={(e) => patch(i, { split_pins: e.target.checked })}
                                                            />
                                                            แต่ละจอใช้พินไม่เหมือนกัน
                                                        </label>
                                                    )}
                                                </div>
                                            ),
                                        )}
                                </>
                            )}
                        </div>
                        {/* ลงของครั้งแรกของตัวเลือกนี้: เปลี่ยนแบบฟอร์มได้ (เช่น ขายเป็นลิงก์เชิญ) บันทึกแล้วจำไว้เลย */}
                        {pack?.fields && pack.isNew && (
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                <label className="flex flex-wrap items-center gap-2">
                                    แบบฟอร์ม
                                    <select
                                        value={newTemplate({ ...pack, fields: null })?.id}
                                        onChange={(e) => setPicked({ ...picked, [pack.id]: e.target.value })}
                                        className="h-10 max-w-full rounded-md border border-input bg-card px-2 text-foreground"
                                    >
                                        {templates.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                {pack.available > 0 && <span>ของเดิม {pack.available} ชิ้นยังขายต่อ ไม่หาย</span>}
                            </div>
                        )}
                        {pack && !pack.fields ? (
                            <p className="rounded-xl bg-pastel-peach p-4 text-sm">
                                {!canManage ? (
                                    "ตัวเลือกนี้ยังไม่เคยลงสต๊อก ให้ผู้ที่จัดการสินค้าได้เป็นคนลงครั้งแรก"
                                ) : (
                                    <>
                                        ตัวเลือกนี้ไม่ได้ตั้งให้ส่งจากสต๊อก เปลี่ยนวิธีส่งก่อนจึงลงข้อมูลได้{" "}
                                        <Link href={`/admin/products/${productId}`} className="text-primary underline">
                                            ไปตั้งค่าที่หน้าสินค้า
                                        </Link>
                                    </>
                                )}
                            </p>
                        ) : (
                            <RuleNote value={f.note} onChange={(note) => patch(i, { note })} rules={rules} canSave={canManage} />
                        )}
                    </section>
                );
            })}

            {/* + คัดลอกฟอร์มล่าสุด · − ลบฟอร์มล่าสุด */}
            <div className="flex flex-col items-center gap-1.5">
                <div className="flex gap-3">
                    <Button
                        size="icon"
                        className="bg-success text-success-foreground hover:bg-success/90"
                        aria-label="เพิ่มบัญชี (คัดลอกฟอร์มบน)"
                        disabled={forms.length >= MAX_FORMS}
                        onClick={addForm}
                    >
                        <Plus aria-hidden="true" />
                    </Button>
                    <Button
                        size="icon"
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        aria-label="ลบฟอร์มล่าสุด"
                        disabled={forms.length === 1}
                        onClick={() => void removeForm(forms.length - 1)}
                    >
                        <Minus aria-hidden="true" />
                    </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                    + คัดลอกฟอร์มบนทั้งหมด แก้แค่อีเมล · − ลบฟอร์มล่าสุด
                </p>
            </div>

            {/* ต้นทุนอยู่ข้างนอกเสมอ: ใช้คิดกำไรในรายงานและราคาแนะนำ (/admin/advisor) */}
            <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-card p-4 text-sm shadow-sm">
                <label className="flex flex-col gap-1.5 sm:max-w-sm">
                    ต้นทุนรวมของรอบนี้ (บาท)
                    <Input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        placeholder="เช่น 100"
                        value={receipt.cost}
                        onChange={(e) => setReceipt({ ...receipt, cost: e.target.value })}
                    />
                </label>
                <p className="text-muted-foreground">
                    {Number(receipt.cost) > 0 && total > 0
                        ? `หาร ${total} ชิ้น ตกชิ้นละ ฿${(Number(receipt.cost) / total).toLocaleString("th-TH", { maximumFractionDigits: 2 })}`
                        : "ใส่ยอดที่จ่ายจริงทั้งหมด ระบบหารต่อชิ้นให้ เพื่อคิดกำไรได้ถูก"}
                </p>
            </div>

            <details className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <summary className="cursor-pointer text-sm text-muted-foreground">
                    เพิ่มเติม (วันที่รับ · ที่มา · นำเข้า CSV · คัดลอกจากรอบก่อน)
                </summary>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
                    <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                        ข้อความถึงลูกค้า (แสดงกับทุกชิ้นของรอบนี้)
                        <Input
                            value={receipt.customer_note}
                            maxLength={1000}
                            onChange={(e) => setReceipt({ ...receipt, customer_note: e.target.value })}
                        />
                    </label>
                    <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                        บันทึกภายใน (ลูกค้าไม่เห็น)
                        <Input
                            value={receipt.note}
                            maxLength={1000}
                            onChange={(e) => setReceipt({ ...receipt, note: e.target.value })}
                        />
                    </label>
                    {mainFields && (
                        <div className="flex flex-wrap gap-2 sm:col-span-2">
                            <CsvImport fields={mainFields} onApply={applyCsv} check={checkCsv} />
                            <Button size="sm" variant="ghost" onClick={openReceipts} disabled={pending}>
                                <History aria-hidden="true" /> คัดลอกจากรอบก่อน
                            </Button>
                        </div>
                    )}
                </div>
            </details>

            <div className="sticky bottom-4 z-10 flex justify-end rounded-2xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur">
                <Button className="w-full sm:w-auto" loading={pending} onClick={preview}>
                    {pending ? null : <Save aria-hidden="true" />}
                    บันทึก {total} ชิ้น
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
                            {summary.forms} ฟอร์ม → <b>{summary.units} ชิ้น</b> · พร้อมขาย{" "}
                            <b className="text-success">{summary.ready}</b>
                            {summary.draft > 0 && (
                                <>
                                    {" "}
                                    · ข้อมูลไม่ครบ <b className="text-warning">{summary.draft}</b>
                                </>
                            )}
                        </p>
                        {summary.expiring.length > 0 && (
                            <p className="rounded-lg bg-pastel-peach p-3">
                                ฟอร์มที่ {summary.expiring.join(", ")}: วันหมดอายุสั้นกว่าจำนวนวันที่ขาย ระบบยังขายตามคิว
                                และจะแจ้งเตือนให้คุณจัดการเมื่อขายออก
                            </p>
                        )}
                        {summary.problems.length > 0 && (
                            <ul className="flex max-h-48 flex-col gap-1 overflow-auto rounded-lg bg-pastel-peach p-3">
                                {summary.problems.map((p, n) => (
                                    <li key={n}>
                                        ฟอร์มที่ {p.form_no}: {p.message}
                                    </li>
                                ))}
                            </ul>
                        )}
                        {(summary.duplicates?.length ?? 0) > 0 && (
                            <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3">
                                <p className="font-medium text-destructive">
                                    พบรายการซ้ำ {summary.duplicates!.length} รายการ
                                </p>
                                <ul className="flex max-h-48 flex-col gap-1 overflow-auto">
                                    {summary.duplicates!.map((d, n) => (
                                        <li key={n}>
                                            ฟอร์มที่ {d.form_no} · {d.slot ? `จอ ${d.slot}` : "ไม่ระบุจอ"} · {d.label}{" "}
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
                        {summary.draft > 0 && (
                            <p className="text-muted-foreground">
                                ชิ้นที่ข้อมูลไม่ครบจะเก็บไว้ก่อน ยังไม่ขาย กดปุ่มแก้ข้อมูลในตารางสต๊อกเพื่อกรอกเพิ่มได้
                            </p>
                        )}
                    </div>
                )}
            </Modal>

            <Modal
                open={copyList !== null}
                onOpenChange={(o) => !o && setCopyList(null)}
                title="คัดลอกจากรอบรับเข้าก่อนหน้า"
                description="ได้เฉพาะโครง (จอ อีเมล หมายเหตุ) ไม่คัดลอกรหัสผ่าน PIN โค้ด หรือลิงก์"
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
                                            ...emptyForm(variantId),
                                            values: f.values,
                                            slots: f.slots ?? [],
                                            no_slot: !f.slots?.length,
                                            note: f.note ?? "",
                                        })),
                                    );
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

/** ช่องติ๊กเลขจอ แถวละ 5 · «-» = ไม่ระบุจอ */
function SlotPicker({
    slots,
    noSlot,
    onToggle,
    onAll,
    onNoSlot,
}: {
    slots: number[];
    noSlot: boolean;
    onToggle: (slot: number) => void;
    onAll: (all: boolean) => void;
    onNoSlot: () => void;
}) {
    const all = slots.length === SLOT_NUMBERS.length;
    const box = "flex min-h-10 cursor-pointer items-center gap-2";
    return (
        <fieldset className="min-w-0 text-sm">
            <legend className="mb-1.5">
                จอ/ที่ <span className="text-muted-foreground">(1 เลข = 1 ชิ้น)</span>{" "}
                <button type="button" className="text-primary hover:underline" onClick={() => onAll(!all)}>
                    {all ? "ล้างที่เลือก" : "เลือกทั้งหมด"}
                </button>
            </legend>
            <div className="grid grid-cols-5">
                {SLOT_NUMBERS.map((n) => (
                    <label key={n} className={box}>
                        <input
                            type="checkbox"
                            className="size-5 accent-primary"
                            checked={slots.includes(n)}
                            onChange={() => onToggle(n)}
                        />
                        {n}
                    </label>
                ))}
                <label className={cn(box, "col-span-5")}>
                    <input type="checkbox" className="size-5 accent-primary" checked={noSlot} onChange={onNoSlot} />
                    - <span className="text-muted-foreground">ไม่ระบุจอ</span>
                </label>
            </div>
        </fieldset>
    );
}
