"use client";

import { Download, FileUp, Upload } from "lucide-react";
import { useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal, toast } from "@/components/ui/overlay";
import type { TemplateField } from "@/lib/premium";
import { type CsvForm, type CsvRow, csvTemplate, csvToForms, parseCsv } from "@/lib/premium-csv";
import { cn } from "@/lib/utils";

/** รายการซ้ำจาก API (saveStock dry_run → summary.duplicates) */
export interface Duplicate {
    form_no: number;
    slot: number | null;
    label: string;
    value: string;
    where: "batch" | "stock";
}

/**
 * ปุ่ม «นำเข้า CSV» ในหน้าเพิ่มสต๊อก (stock-intake.tsx)
 *   1) ดาวน์โหลดไฟล์ตัวอย่าง (หัวคอลัมน์จากแม่แบบ) → กรอกใน Excel/Google Sheets → บันทึกเป็น CSV
 *   2) เลือกไฟล์หรือวางข้อความ → พรีวิวทุกแถว: ฟอร์มที่ได้ จอ ช่องที่ขาด และรายการซ้ำ (ในไฟล์ + กับสต๊อกเดิม)
 *   3) «ใส่ลงฟอร์ม» → ได้ฟอร์มในหน้าเดิม แก้ต่อได้ แล้วกด «บันทึกทั้งหมด» ตามปกติ
 */
export default function CsvImport({
    fields,
    onApply,
    check,
}: {
    fields: TemplateField[];
    onApply: (forms: CsvForm[]) => void;
    /** ตรวจซ้ำกับสต๊อกเดิมผ่าน API (dry_run) */
    check: (forms: CsvForm[]) => Promise<Duplicate[] | null>;
}) {
    const [open, setOpen] = useState(false);
    const [text, setText] = useState("");
    const [result, setResult] = useState<{ forms: CsvForm[]; rows: CsvRow[]; unknown: string[] } | null>(null);
    const [dups, setDups] = useState<Duplicate[]>([]);
    const [pending, start] = useTransition();

    function download() {
        const blob = new Blob([csvTemplate(fields)], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "premium-stock-template.csv";
        a.click();
        URL.revokeObjectURL(a.href);
    }

    function read(src: string) {
        setText(src);
        const r = csvToForms(parseCsv(src), fields);
        if ("error" in r) {
            setResult(null);
            setDups([]);
            return void toast.error(r.error);
        }
        setResult(r);
        start(async () => setDups((await check(r.forms)) ?? []));
    }

    const dupOf = (row: CsvRow) =>
        dups.find((d) => d.form_no === row.form_no && (d.slot === row.slot || (!d.slot && !row.slot)));
    const bad = result?.rows.filter((r) => r.problems.length || dupOf(r)).length ?? 0;

    return (
        <>
            <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
                <FileUp aria-hidden="true" /> นำเข้า CSV
            </Button>
            <Modal
                open={open}
                onOpenChange={setOpen}
                size="lg"
                title="นำเข้าสต๊อกจากไฟล์ CSV"
                description="1 แถว = 1 จอ · แถวที่เป็นบัญชีเดียวกันจะรวมเป็นฟอร์มเดียวให้อัตโนมัติ"
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setOpen(false)}>
                            ยกเลิก
                        </Button>
                        <Button
                            disabled={!result?.forms.length || pending}
                            onClick={() => {
                                onApply(result!.forms);
                                toast.success(`ใส่ลงฟอร์มแล้ว ${result!.forms.length} ฟอร์ม`, {
                                    description: "ตรวจอีกครั้งแล้วกด «บันทึกทั้งหมด»",
                                });
                                setOpen(false);
                                setText("");
                                setResult(null);
                                setDups([]);
                            }}
                        >
                            <Upload aria-hidden="true" /> ใส่ลงฟอร์ม ({result?.forms.length ?? 0} ฟอร์ม)
                        </Button>
                    </>
                }
            >
                <div className="flex flex-col gap-3 text-sm">
                    <ol className="list-decimal space-y-1 ps-5 text-muted-foreground">
                        <li>ดาวน์โหลดไฟล์ตัวอย่าง แล้วกรอกใน Excel หรือ Google Sheets</li>
                        <li>บันทึกเป็น CSV (UTF-8) แล้วเลือกไฟล์ หรือคัดลอกมาวางในช่องด้านล่าง</li>
                        <li>ตรวจพรีวิว แถวที่มีปัญหาจะเป็นสีส้ม</li>
                    </ol>
                    <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="soft" onClick={download}>
                            <Download aria-hidden="true" /> ดาวน์โหลดไฟล์ตัวอย่าง
                        </Button>
                        <label
                            className={cn(
                                "inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-primary/60 px-4 py-1.5 text-sm text-primary hover:bg-primary/5",
                            )}
                        >
                            <FileUp aria-hidden="true" className="size-4" /> เลือกไฟล์ CSV
                            <input
                                type="file"
                                accept=".csv,text/csv"
                                className="sr-only"
                                onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    if (f) read(await f.text());
                                    e.target.value = "";
                                }}
                            />
                        </label>
                    </div>
                    <textarea
                        aria-label="วางข้อมูล CSV"
                        value={text}
                        rows={4}
                        placeholder={"จอ,อีเมล,รหัสผ่าน,PIN\n1,family01@mail.com,Abc12345,1001"}
                        onChange={(e) => setText(e.target.value)}
                        onBlur={() => text.trim() && read(text)}
                        className="rounded-xl border border-input bg-card p-3 font-mono text-xs"
                    />

                    {result && (
                        <>
                            <p>
                                {result.rows.length} แถว → <b>{result.forms.length} ฟอร์ม</b>
                                {bad > 0 ? (
                                    <span className="text-warning"> · มีปัญหา {bad} แถว</span>
                                ) : (
                                    <span className="text-success"> · ไม่พบปัญหา</span>
                                )}
                                {pending && <span className="text-muted-foreground"> · กำลังตรวจซ้ำกับสต๊อกเดิม…</span>}
                            </p>
                            {result.unknown.length > 0 && (
                                <p className="rounded-lg bg-pastel-peach p-2 text-xs">
                                    ไม่รู้จักคอลัมน์: {result.unknown.join(", ")} (ข้ามไป)
                                </p>
                            )}
                            {/* มือถือ: แต่ละแถวไฟล์เป็นการ์ด (vz-card-table ใน styles/globals.css) */}
                            <div className="max-h-72 overflow-auto rounded-xl border border-border max-md:border-0">
                                <table className="vz-card-table w-full text-xs">
                                    <thead className="sticky top-0 bg-muted text-left">
                                        <tr>
                                            <th className="p-2">แถว</th>
                                            <th className="p-2">ฟอร์ม</th>
                                            <th className="p-2">จอ</th>
                                            <th className="p-2">บัญชี</th>
                                            <th className="p-2">ผลตรวจ</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {result.rows.map((r) => {
                                            const d = dupOf(r);
                                            const notes = [
                                                ...r.problems,
                                                ...(d ? [d.where === "stock" ? "ซ้ำกับสต๊อกเดิม" : "ซ้ำในไฟล์นี้"] : []),
                                            ];
                                            return (
                                                <tr
                                                    key={r.line}
                                                    className={cn(
                                                        "border-t border-border",
                                                        notes.length && "bg-pastel-peach/60",
                                                    )}
                                                >
                                                    <td className="p-2" data-label="แถว">{r.line}</td>
                                                    <td className="p-2" data-label="ฟอร์ม">{r.form_no}</td>
                                                    <td className="p-2" data-label="จอ">{r.slot ?? "–"}</td>
                                                    <td className="max-w-40 truncate p-2" data-label="บัญชี">{r.label}</td>
                                                    <td className="p-2" data-label="ผลตรวจ">
                                                        {notes.length ? (
                                                            notes.join(" · ")
                                                        ) : (
                                                            <Badge tone="mint">ว่าง พร้อมขาย</Badge>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            </Modal>
        </>
    );
}
