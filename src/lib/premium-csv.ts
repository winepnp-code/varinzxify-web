import { FIELD_KINDS, isDateKind, type TemplateField } from "./premium";

/**
 * นำเข้าสต๊อกแอปพรีเมียมจากไฟล์ CSV (ใช้ใน components/features/admin/premium/csv-import.tsx)
 *   กติกา: 1 แถว = 1 จอ · หัวคอลัมน์ = ชื่อช่องหรือคีย์ของแม่แบบ + คอลัมน์ "จอ" (ว่าง/"-" = ไม่มีหมายเลขจอ)
 *   แถวที่ข้อมูลบัญชีเหมือนกัน (ทุกช่องยกเว้นจอและ PIN แยกจอ) รวมเป็น 1 ฟอร์มให้อัตโนมัติ
 *   วันเวลา: 2026-12-31 23:59 · 31/12/2026 23:59 · 31/12/2569 (ปี พ.ศ.) → รูปแบบช่อง datetime-local
 * ตรวจซ้ำกับสต๊อกเดิมทำที่ API (saveStock dry_run → summary.duplicates)
 */

/** แยก CSV เป็นแถว/คอลัมน์ (รองรับ "เครื่องหมายคำพูด", จุลภาคในค่า, BOM, \r\n) */
export function parseCsv(text: string): string[][] {
    const src = text.replace(/^﻿/, "");
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let quoted = false;
    for (let i = 0; i < src.length; i++) {
        const ch = src[i]!;
        if (quoted) {
            if (ch === '"' && src[i + 1] === '"') {
                cell += '"';
                i++;
            } else if (ch === '"') quoted = false;
            else cell += ch;
        } else if (ch === '"') quoted = true;
        else if (ch === ",") {
            row.push(cell);
            cell = "";
        } else if (ch === "\n" || ch === "\r") {
            if (ch === "\r" && src[i + 1] === "\n") i++;
            row.push(cell);
            rows.push(row);
            row = [];
            cell = "";
        } else cell += ch;
    }
    if (cell || row.length) {
        row.push(cell);
        rows.push(row);
    }
    // ตัดแถวว่างทั้งแถว
    return rows.filter((r) => r.some((c) => c.trim()));
}

const SLOT_HEADERS = ["จอ", "จอ/ที่", "slot", "screen", "ที่"];
const norm = (s: string) => s.trim().toLowerCase();

/** ช่องที่แอดมินกรอกในสต๊อก (ไม่รวมช่องจอ) */
const stockInputs = (fields: TemplateField[]) => fields.filter((f) => f.audience === "stock" && f.kind !== "slot");

/** ไฟล์ตัวอย่าง: หัวคอลัมน์จากแม่แบบ + 2 แถวตัวอย่าง (บัญชีเดียวกัน จอ 1 และ 2) */
export function csvTemplate(fields: TemplateField[]) {
    const cols = stockInputs(fields);
    const hasSlot = fields.some((f) => f.audience === "stock" && f.kind === "slot");
    const head = [...(hasSlot ? ["จอ"] : []), ...cols.map((f) => f.label)];
    const sample = (slot: number) => [
        ...(hasSlot ? [String(slot)] : []),
        ...cols.map((f) =>
            isDateKind(f.kind) ? "2027-12-31 23:59" : f.kind === "pin" ? `${1000 + slot}` : FIELD_KINDS[f.kind].sample,
        ),
    ];
    const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    return "﻿" + [head, sample(1), ...(hasSlot ? [sample(2)] : [])].map((r) => r.map(esc).join(",")).join("\r\n");
}

/** วันเวลาในไฟล์ → "YYYY-MM-DDTHH:mm" (ช่อง datetime-local) · อ่านไม่ออก = คืนค่าเดิม (API แจ้งรูปแบบผิด) */
export function toLocalDateTime(v: string) {
    const s = v.trim();
    if (!s) return "";
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (m)
        return `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}T${(m[4] ?? "23").padStart(2, "0")}:${m[5] ?? "59"}`;
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
    if (m) {
        const year = Number(m[3]) > 2400 ? Number(m[3]) - 543 : Number(m[3]); // ปี พ.ศ. → ค.ศ.
        return `${year}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}T${(m[4] ?? "23").padStart(2, "0")}:${m[5] ?? "59"}`;
    }
    return s;
}

export interface CsvForm {
    client_key: string;
    values: Record<string, string>;
    slots: number[];
    pins: Record<string, string>;
}
export interface CsvRow {
    /** เลขแถวในไฟล์ (นับหัวคอลัมน์เป็นแถว 1) */
    line: number;
    form_no: number;
    slot: number | null;
    /** ค่าที่ใช้ดูง่าย (อีเมล/โค้ด) */
    label: string;
    problems: string[];
}

/**
 * แปลงแถว CSV → ฟอร์มสต๊อก (ใส่ลงหน้าเพิ่มสต๊อกได้เลย)
 * คืน error (หัวคอลัมน์ผิด) หรือ forms + rows สำหรับพรีวิว
 */
export function csvToForms(
    table: string[][],
    fields: TemplateField[],
): { error: string } | { forms: CsvForm[]; rows: CsvRow[]; unknown: string[] } {
    if (table.length < 2) return { error: "ไม่พบข้อมูล: ต้องมีหัวคอลัมน์ 1 แถว และข้อมูลอย่างน้อย 1 แถว" };
    const cols = stockInputs(fields);
    const hasSlot = fields.some((f) => f.audience === "stock" && f.kind === "slot");
    const perSlotPin = cols.find((f) => f.kind === "pin" && f.per_slot);
    const header = table[0]!.map(norm);
    const slotCol = header.findIndex((h) => SLOT_HEADERS.includes(h));
    const colOf = new Map<string, number>();
    for (const f of cols) {
        const i = header.findIndex((h) => h === norm(f.label) || h === norm(f.key));
        if (i >= 0) colOf.set(f.key, i);
    }
    if (!colOf.size) return { error: "หัวคอลัมน์ไม่ตรงกับแม่แบบ กรุณาดาวน์โหลดไฟล์ตัวอย่าง" };
    const unknown = table[0]!.filter((_, i) => i !== slotCol && ![...colOf.values()].includes(i));

    const forms: CsvForm[] = [];
    const groups = new Map<string, number>(); // ข้อมูลบัญชี → ลำดับฟอร์ม
    const rows: CsvRow[] = [];
    table.slice(1).forEach((r, n) => {
        const line = n + 2;
        const problems: string[] = [];
        const values: Record<string, string> = {};
        for (const f of cols) {
            if (f === perSlotPin) continue;
            const raw = (r[colOf.get(f.key) ?? -1] ?? "").trim();
            values[f.key] = isDateKind(f.kind) ? toLocalDateTime(raw) : raw;
        }
        const pin = perSlotPin ? (r[colOf.get(perSlotPin.key) ?? -1] ?? "").trim() : "";

        // จอ: ว่าง หรือ "-" = ไม่มีหมายเลขจอ · ใส่หลายจอในช่องเดียวได้ เช่น "2 3 4" หรือ "2,3"
        const rawSlot = hasSlot && slotCol >= 0 ? (r[slotCol] ?? "").trim() : "";
        const slots =
            !rawSlot || rawSlot === "-"
                ? []
                : rawSlot
                      .replace(/^จอ\s*/, "")
                      .split(/[\s,/]+/)
                      .filter(Boolean)
                      .map(Number);
        if (slots.some((s) => !Number.isInteger(s) || s < 1 || s > 10)) {
            problems.push(`จอ "${rawSlot}" ไม่ถูกต้อง (ใช้ 1–10)`);
            slots.length = 0;
        }
        for (const f of cols)
            if (f.required && f !== perSlotPin && !values[f.key]) problems.push(`ขาด ${f.label} (บันทึกเป็นร่าง)`);
        if (perSlotPin?.required && !pin) problems.push(`ขาด ${perSlotPin.label} (บันทึกเป็นร่าง)`);

        // รวมแถวบัญชีเดียวกันเป็นฟอร์มเดียว (เฉพาะแถวที่มีหมายเลขจอ)
        const key = JSON.stringify(values);
        let idx = slots.length ? groups.get(key) : undefined;
        if (idx === undefined) {
            idx = forms.length;
            forms.push({
                client_key: crypto.randomUUID(),
                values: { ...values, ...(perSlotPin && !slots.length && pin ? { [perSlotPin.key]: pin } : {}) },
                slots: [],
                pins: {},
            });
            if (slots.length) groups.set(key, idx);
        }
        const form = forms[idx]!;
        for (const s of slots) {
            if (form.slots.includes(s)) {
                problems.push(`จอ ${s} ซ้ำในไฟล์ (บัญชีเดียวกัน)`);
                continue;
            }
            form.slots.push(s);
            if (perSlotPin && pin) form.pins[String(s)] = pin;
        }
        const id = cols.find((f) => ["email", "code", "invite_link"].includes(f.kind) && values[f.key]);
        rows.push({
            line,
            form_no: idx + 1,
            slot: slots[0] ?? null,
            label: id ? (FIELD_KINDS[id.kind].secret ? "••••" + values[id.key]!.slice(-2) : values[id.key]!) : "-",
            problems,
        });
    });
    return { forms, rows, unknown };
}
