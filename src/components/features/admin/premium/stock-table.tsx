"use client";

import { BellRing, CheckCheck, Columns3, Download, Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { bulkPremiumUnits, clearPremiumStock, loadPremiumItems, withdrawPremiumStock } from "@/app/actions/premium";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Input, SearchInput } from "@/components/ui/input";
import { confirm, Modal, Popover, Tip, toast } from "@/components/ui/overlay";
import { Skeleton } from "@/components/ui/skeleton";
import { type TemplateField, UNIT_STATUS } from "@/lib/premium";
import { cn } from "@/lib/utils";

import { LocalStatusToggle } from "../status-toggle";
import type { RuleForm } from "./rule-note";
import { SetEditor, SetNotify } from "./set-editor";

type Page = Extract<Awaited<ReturnType<typeof loadPremiumItems>>, { ok: true }>["data"];

/** คอลัมน์ที่เปิด/ปิดได้ (ปุ่ม «แสดงคอลัมน์») */
const COLUMNS = [
    { key: "text", label: "ข้อมูล" },
    { key: "ref", label: "รหัสอ้างอิง" },
    { key: "status", label: "สถานะ" },
    { key: "updated", label: "อัปเดตล่าสุด" },
] as const;
type ColumnKey = (typeof COLUMNS)[number]["key"];

/** ปุ่มอัปเดตหลายชิ้น → API POST /admin/premium/units/bulk */
const BULK = [
    { action: "pause", label: "ซ่อน", icon: EyeOff, hint: "ไม่ขายจนกว่าจะเปิดอีกครั้ง" },
    { action: "resume", label: "เปิดขาย", icon: Eye, hint: "ชิ้นที่ซ่อนไว้กลับมาพร้อมขาย" },
    { action: "reviewed", label: "ตรวจแล้ว ขายต่อได้", icon: CheckCheck, hint: "ชิ้นที่รอตรวจสอบกลับมาขาย" },
    { action: "void", label: "ลบ", icon: Trash2, hint: "ไม่ขายอีก" },
] as const;

const UNSOLD = ["available", "draft", "paused", "expired"];
const CLEAR_WORD = "ลบทั้งหมด";
const SIZES = [10, 20, 50];
const thaiTime = (iso: string) =>
    new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "long", timeStyle: "short" });
const field = "h-11 rounded-md border border-input bg-card px-3 text-sm";

/** บันทึกข้อความเป็นไฟล์ .txt ในเครื่อง (นำหน้าด้วย BOM ให้ Notepad อ่านไทยถูก) */
function download(name: string, text: string) {
    const url = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * ตารางสต๊อก 1 ชิ้น = 1 แถว ของแพ็กเกจเดียว → API GET /admin/premium/stock-items (premium.items.ts)
 *   ค่าเริ่มต้นเรียงตามลำดับที่จะขายจริง · ค้นหา/กรอง/แบ่งหน้าอยู่ในหน้านี้ ไม่ใส่ใน URL (คำค้นอาจเป็นรหัสผ่าน)
 *   ดึงสต๊อกออก = ได้ไฟล์แล้วเลิกขาย · ลบสต๊อกทั้งหมด = เฉพาะที่ยังไม่ขาย · ของที่ขายแล้วไม่ถูกแตะ
 *   ใช้ที่ app/admin/products/[id]/stock และ app/admin/premium?tab=units
 */
export default function StockTable({
    variantId,
    name,
    fields,
    rules,
    canManage,
    justSaved = false,
    addHref,
}: {
    variantId: string;
    /** ชื่อตัวเลือก (แสดงบนหัวตารางและชื่อไฟล์) */
    name: string;
    fields: TemplateField[];
    rules: RuleForm[];
    canManage: boolean;
    /** เพิ่งบันทึกของใหม่ → เรียงล่าสุดก่อน */
    justSaved?: boolean;
    /** ปุ่ม «เพิ่มสต๊อก» → หน้าฟอร์ม */
    addHref?: string;
}) {
    const router = useRouter();
    const [query, setQuery] = useState({ q: "", status: "", sort: justSaved ? "new" : "sale", size: 10, page: 1 });
    const [search, setSearch] = useState("");
    const [reload, setReload] = useState(0);
    const [data, setData] = useState<Page | null>(null);
    const [failed, setFailed] = useState("");
    const [loading, startLoad] = useTransition();
    const [pending, start] = useTransition();
    const [picked, setPicked] = useState<string[]>([]);
    const [columns, setColumns] = useState<ColumnKey[]>(COLUMNS.map((c) => c.key));
    const [editing, setEditing] = useState<string | null>(null);
    const [notifying, setNotifying] = useState<string | null>(null);
    const [take, setTake] = useState<string | null>(null);
    const [clearWord, setClearWord] = useState<string | null>(null);

    /** เปลี่ยนตัวกรอง = กลับหน้าแรก และล้างที่ติ๊กไว้ (กันเผลอจัดการแถวที่มองไม่เห็น) */
    const change = (next: Partial<typeof query>) => {
        setPicked([]);
        setQuery((old) => ({ ...old, page: 1, ...next }));
    };

    useEffect(() => {
        let current = true;
        startLoad(async () => {
            const res = await loadPremiumItems({
                variant: variantId,
                q: query.q || undefined,
                status: query.status || undefined,
                sort: query.sort,
                page: String(query.page),
                size: String(query.size),
            });
            if (!current) return;
            setFailed(res.ok ? "" : res.message);
            if (res.ok) setData(res.data);
        });
        return () => {
            current = false;
        };
    }, [variantId, query, reload]);

    // พิมพ์ค้นหาแล้วหยุดครู่หนึ่ง → ค้นให้เอง
    useEffect(() => {
        const wait = setTimeout(() => {
            if (search.trim() !== query.q) change({ q: search.trim() });
        }, 400);
        return () => clearTimeout(wait);
    }, [search, query.q]);

    /** ทำรายการเสร็จ → โหลดตารางใหม่ + ตัวเลขคงเหลือบนแท็บ */
    function done() {
        setPicked([]);
        setReload((n) => n + 1);
        router.refresh();
    }

    const items = data?.items ?? [];
    const counts = data?.counts ?? {};
    const unsold = UNSOLD.reduce((n, s) => n + (counts[s] ?? 0), 0);
    const ready4sale = counts.available ?? 0;
    // ขายแล้ว/กำลังขาย/ลบแล้ว ติ๊กไม่ได้
    const canPick = (status: string) => UNSOLD.includes(status) || status === "review";
    const pickable = items.filter((r) => canPick(r.status)).map((r) => r.id);
    const allPicked = pickable.length > 0 && pickable.every((id) => picked.includes(id));
    const reviewing = items.some((r) => r.status === "review" && picked.includes(r.id));
    const show = (key: ColumnKey) => columns.includes(key);
    const filtered = Boolean(query.q || query.status);

    async function runBulk(action: (typeof BULK)[number]["action"], label: string) {
        const ids = picked;
        if (
            action === "void" &&
            !(await confirm({
                title: `ลบสต๊อก ${ids.length} ชิ้น?`,
                description: "ชิ้นที่ลบจะไม่ถูกขายอีก ดูย้อนหลังได้ที่สถานะ «ลบ/ดึงออกแล้ว»",
                confirmText: "ลบ",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await bulkPremiumUnits({ ids, action });
            if (!res.ok) return void toast.error(res.message);
            toast.success(`${label} ${res.data.changed} ชิ้น`, {
                description: res.data.skipped ? `ข้าม ${res.data.skipped} ชิ้น (สถานะไม่ตรงเงื่อนไข)` : undefined,
            });
            done();
        });
    }

    /** ปุ่มในแถว: ซ่อน / เปิดขาย / ลบ ทีละชิ้น (API เดียวกับแบบหลายชิ้น) */
    async function runOne(id: string, ref: string, action: "pause" | "resume" | "void") {
        if (
            action === "void" &&
            !(await confirm({
                title: `ลบสต๊อก ${ref}?`,
                description: "ชิ้นนี้จะไม่ถูกขายอีก ดูย้อนหลังได้ที่สถานะ «ลบ/ดึงออกแล้ว»",
                confirmText: "ลบ",
                danger: true,
            }))
        )
            return;
        start(async () => {
            const res = await bulkPremiumUnits({ ids: [id], action });
            if (!res.ok) return void toast.error(res.message);
            // สถานะเปลี่ยนไปก่อนแล้ว เช่น ลูกค้าเพิ่งซื้อตัดหน้า → โหลดตารางใหม่ให้เห็นสถานะจริง
            if (!res.data.changed) toast.error("ทำรายการไม่ได้ สถานะของชิ้นนี้เพิ่งเปลี่ยน (ลูกค้าอาจเพิ่งซื้อไป)");
            else toast.success(action === "void" ? "ลบแล้ว 1 ชิ้น" : action === "pause" ? "ซ่อนแล้ว ชิ้นนี้จะไม่ถูกขาย" : "พร้อมขายแล้ว");
            done();
        });
    }

    const count = Number(take);
    const takeOk = Number.isInteger(count) && count >= 1 && count <= Math.min(ready4sale, 500);
    function withdraw() {
        start(async () => {
            const res = await withdrawPremiumStock(variantId, count);
            if (!res.ok) return void toast.error(res.message);
            const list = res.data.items;
            setTake(null);
            done();
            if (!list.length) return void toast.error("ลูกค้าซื้อไปก่อนแล้ว ไม่มีชิ้นไหนถูกดึงออก");
            const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
            download(
                `สต๊อก-${name.replace(/[\\/:*?"<>|]/g, "-")}-${day}.txt`,
                list.map((r) => `รหัสอ้างอิง: ${r.ref}\n${r.text}`).join("\n\n--------------------\n\n"),
            );
            toast.success(`ดึงออกแล้ว ${list.length} ชิ้น`, {
                description: "บันทึกเป็นไฟล์ให้แล้ว · ดูย้อนหลังได้ที่สถานะ «ลบ/ดึงออกแล้ว»",
            });
        });
    }

    function clearAll() {
        start(async () => {
            const res = await clearPremiumStock(variantId);
            if (!res.ok) return void toast.error(res.message);
            setClearWord(null);
            toast.success(`ลบสต๊อกแล้ว ${res.data.removed} ชิ้น`);
            done();
        });
    }

    // สลับตาราง/การ์ดตามความกว้างของกล่อง (ไม่ใช่ของจอ) → แท็บเล็ตที่ตารางกว้างไม่พอได้การ์ด ปุ่มท้ายแถวจึงไม่หลุดขอบ
    const cell = "px-4 py-3 align-top @max-4xl:p-0";
    return (
        <section aria-label="ตารางสต๊อก" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <h2 className="me-auto text-lg font-semibold">
                    สต๊อกสินค้า · {name}
                    <span className="ms-2 text-sm font-normal text-muted-foreground">พร้อมขาย {ready4sale} ชิ้น</span>
                </h2>
                {addHref && (
                    <Button asChild size="sm" className="max-sm:order-last max-sm:h-11 max-sm:w-full">
                        <Link href={addHref}>
                            <Plus aria-hidden="true" /> เพิ่มสต๊อก
                        </Link>
                    </Button>
                )}
                <Button size="sm" variant="outline" disabled={pending || !ready4sale} onClick={() => setTake("1")}>
                    <Download aria-hidden="true" /> ดึงสต๊อกออก
                </Button>
                <Button
                    size="sm"
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    disabled={pending || !unsold}
                    onClick={() => setClearWord("")}
                >
                    <Trash2 aria-hidden="true" /> ลบสต๊อกทั้งหมด
                </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <SearchInput
                    label="ค้นหาสต๊อก"
                    placeholder="ค้นหาอีเมล หรือรหัสอ้างอิง"
                    className="min-w-56 flex-1"
                    autoComplete="off"
                    maxLength={120}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <select
                    aria-label="กรองสถานะ"
                    className={field}
                    value={query.status}
                    onChange={(e) => change({ status: e.target.value })}
                >
                    <option value="">ทุกสถานะ</option>
                    {Object.entries(UNIT_STATUS).map(([key, s]) => (
                        <option key={key} value={key}>
                            {s.label} ({counts[key] ?? 0})
                        </option>
                    ))}
                </select>
                <select aria-label="เรียงตาม" className={field} value={query.sort} onChange={(e) => change({ sort: e.target.value })}>
                    <option value="sale">ลำดับที่จะขาย</option>
                    <option value="new">เพิ่งลงล่าสุด</option>
                </select>
                <select
                    aria-label="จำนวนต่อหน้า"
                    className={field}
                    value={query.size}
                    onChange={(e) => change({ size: Number(e.target.value) })}
                >
                    {SIZES.map((n) => (
                        <option key={n} value={n}>
                            {n} รายการ
                        </option>
                    ))}
                </select>
                <Popover
                    align="end"
                    label="เลือกคอลัมน์ที่จะแสดง"
                    trigger={
                        <Button variant="outline" size="sm" className="h-11">
                            <Columns3 aria-hidden="true" /> แสดงคอลัมน์
                        </Button>
                    }
                >
                    <fieldset className="flex flex-col text-sm">
                        <legend className="mb-1 font-medium">คอลัมน์ที่จะแสดง</legend>
                        {COLUMNS.map((c) => (
                            <label key={c.key} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 hover:bg-muted">
                                <input
                                    type="checkbox"
                                    checked={show(c.key)}
                                    onChange={(e) =>
                                        setColumns((cs) => (e.target.checked ? [...cs, c.key] : cs.filter((k) => k !== c.key)))
                                    }
                                />
                                {c.label}
                            </label>
                        ))}
                    </fieldset>
                </Popover>
            </div>

            {failed ? (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-pastel-peach p-4 text-sm">
                    โหลดสต๊อกไม่สำเร็จ: {failed}
                    <Button size="sm" variant="outline" onClick={() => setReload((n) => n + 1)}>
                        ลองใหม่
                    </Button>
                </div>
            ) : !data ? (
                <Skeleton className="h-64 w-full rounded-2xl" />
            ) : (
                <div className="@container">
                <div
                    aria-busy={loading}
                    className={cn(
                        "transition-opacity @4xl:overflow-x-auto @4xl:rounded-2xl @4xl:border @4xl:border-border @4xl:bg-card @4xl:shadow-sm",
                        loading && "opacity-60",
                    )}
                >
                    {pickable.length > 0 && (
                        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 px-4 text-sm @max-4xl:px-0">
                            <input
                                type="checkbox"
                                className="size-5 accent-primary"
                                checked={allPicked}
                                onChange={() => setPicked(allPicked ? [] : pickable)}
                            />
                            เลือกทั้งหน้านี้
                        </label>
                    )}
                    {/* จอกว้าง = ตาราง · มือถือ/แท็บเล็ต = แต่ละแถวเป็นการ์ด บรรทัดแรกคือ ติ๊ก รหัส สถานะ (ชุดเดียวกัน ไม่ render ซ้ำ) */}
                    <table className="w-full text-sm @max-4xl:block">
                        <thead className="border-y border-border bg-muted/40 text-left text-xs text-muted-foreground @max-4xl:hidden">
                            <tr>
                                <th scope="col" className="w-10 px-4 py-2.5">
                                    <span className="sr-only">เลือก</span>
                                </th>
                                {COLUMNS.filter((c) => show(c.key)).map((c) => (
                                    <th key={c.key} scope="col" className="px-4 py-2.5 font-medium">
                                        {c.label}
                                    </th>
                                ))}
                                <th scope="col" className="px-4 py-2.5">
                                    <span className="sr-only">จัดการ</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="@max-4xl:grid @max-4xl:gap-3 @2xl:@max-4xl:grid-cols-2 @4xl:divide-y @4xl:divide-border">
                            {/* ไม่มีของ = ยังเห็นหัวตาราง พร้อมบอกว่าต้องทำอะไร */}
                            {!items.length && (
                                <tr className="@max-4xl:col-span-full @max-4xl:rounded-2xl @max-4xl:border @max-4xl:border-border @max-4xl:bg-card">
                                    <td colSpan={columns.length + 2} className="p-8 text-center text-muted-foreground">
                                        {filtered
                                            ? "ไม่พบสต๊อกตามที่ค้นหา"
                                            : "ยังไม่มีสต๊อกของตัวเลือกนี้ · กด «เพิ่มสต๊อก» แล้วของจะขึ้นในตารางนี้ทีละชิ้น"}
                                    </td>
                                </tr>
                            )}
                            {items.map((r) => {
                                const st = UNIT_STATUS[r.status] ?? { label: r.status, tone: "neutral" as const };
                                return (
                                    <tr
                                        key={r.id}
                                        className={cn(
                                            "@max-4xl:flex @max-4xl:flex-wrap @max-4xl:items-center @max-4xl:gap-x-3 @max-4xl:gap-y-1.5 @max-4xl:rounded-2xl @max-4xl:border @max-4xl:border-border @max-4xl:bg-card @max-4xl:px-4 @max-4xl:py-2 @max-4xl:shadow-sm",
                                            picked.includes(r.id) && "bg-primary/5 @max-4xl:border-primary",
                                        )}
                                    >
                                        <td className={cn(cell, "@max-4xl:empty:hidden")}>
                                            {canPick(r.status) && (
                                                // กรอบรอบช่องติ๊กกดได้ 44px ให้พอดีนิ้ว
                                                <label className="-m-3 flex size-11 cursor-pointer items-center justify-center">
                                                <input
                                                    type="checkbox"
                                                    className="size-5 accent-primary"
                                                    aria-label={`เลือก ${r.ref}`}
                                                    checked={picked.includes(r.id)}
                                                    onChange={(e) =>
                                                        setPicked((p) => (e.target.checked ? [...p, r.id] : p.filter((id) => id !== r.id)))
                                                    }
                                                />
                                                </label>
                                            )}
                                        </td>
                                        {show("text") && (
                                            <td className={cn(cell, "@4xl:min-w-64 @max-4xl:order-1 @max-4xl:basis-full")}>
                                                <pre
                                                    tabIndex={0}
                                                    aria-label={`ข้อมูล ${r.ref}`}
                                                    className="max-h-36 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-3 font-sans text-[13px] leading-relaxed wrap-anywhere"
                                                >
                                                    {r.text}
                                                </pre>
                                            </td>
                                        )}
                                        {show("ref") && (
                                            <td className={cell}>
                                                <span className="sr-only">รหัสอ้างอิง </span>
                                                <code className="text-[13px]">{r.ref}</code>
                                            </td>
                                        )}
                                        {show("status") && (
                                            <td className={cn(cell, "@max-4xl:ms-auto @max-4xl:text-right")}>
                                                {r.status === "available" || r.status === "paused" ? (
                                                    <LocalStatusToggle
                                                        size="sm"
                                                        checked={r.status === "available"}
                                                        onLabel="พร้อมขาย"
                                                        offLabel="ซ่อน (ไม่พร้อมขาย)"
                                                        disabled={pending}
                                                        onChange={(on) => void runOne(r.id, r.ref, on ? "resume" : "pause")}
                                                    />
                                                ) : (
                                                    <Badge tone={st.tone}>{st.label}</Badge>
                                                )}
                                                {r.status === "draft" && r.missing.length > 0 && (
                                                    <p className="mt-1 text-xs text-warning">ขาด {r.missing.join(", ")}</p>
                                                )}
                                                {r.too_soon && (
                                                    <p className="mt-1 text-xs text-warning">วันเหลือไม่ครบแพ็กเกจ ขายตามคิวแล้วแจ้งคุณ</p>
                                                )}
                                            </td>
                                        )}
                                        {show("updated") && (
                                            <td className={cn(cell, "text-muted-foreground @max-4xl:order-2 @max-4xl:text-xs")}>
                                                <span className="@4xl:hidden">อัปเดต </span>
                                                {thaiTime(r.updated_at)}
                                            </td>
                                        )}
                                        <td className={cn(cell, "@max-4xl:order-3 @max-4xl:ms-auto")}>
                                            <div className="flex gap-1 @4xl:justify-end">
                                                <CopyButton
                                                    text={r.text}
                                                    label={`คัดลอก ${r.ref}`}
                                                    done="คัดลอกข้อมูลแล้ว"
                                                    variant="outline"
                                                />
                                                {fields.length > 0 && (UNSOLD.includes(r.status) || r.status === "delivered") && (
                                                    <Tip
                                                        content={
                                                            r.status === "delivered"
                                                                ? "แก้ข้อมูล ลูกค้าเห็นค่าใหม่ในประวัติทันที"
                                                                : "แก้ข้อมูลบัญชีนี้"
                                                        }
                                                    >
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            aria-label={`แก้ข้อมูล ${r.ref}`}
                                                            onClick={() => setEditing(r.set_id)}
                                                        >
                                                            <Pencil aria-hidden="true" />
                                                        </Button>
                                                    </Tip>
                                                )}
                                                {UNSOLD.includes(r.status) && (
                                                    <Tip content="ลบชิ้นนี้">
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="text-destructive"
                                                            aria-label={`ลบ ${r.ref}`}
                                                            disabled={pending}
                                                            onClick={() => void runOne(r.id, r.ref, "void")}
                                                        >
                                                            <Trash2 aria-hidden="true" />
                                                        </Button>
                                                    </Tip>
                                                )}
                                                {r.status === "delivered" && (
                                                    <Tip content="แจ้งลูกค้าที่ใช้บัญชีนี้">
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            aria-label={`แจ้งลูกค้า ${r.ref}`}
                                                            onClick={() => setNotifying(r.set_id)}
                                                        >
                                                            <BellRing aria-hidden="true" />
                                                        </Button>
                                                    </Tip>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                </div>
            )}

            {data && items.length > 0 && (
                <nav aria-label="แบ่งหน้า" className="flex flex-wrap items-center gap-2 text-sm">
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={loading || data.meta.page <= 1}
                        onClick={() => change({ page: data.meta.page - 1 })}
                    >
                        ก่อนหน้า
                    </Button>
                    <span className="text-muted-foreground">
                        หน้า {data.meta.page}/{data.meta.totalPages} · {data.meta.total.toLocaleString("th-TH")} รายการ
                    </span>
                    <Button
                        size="sm"
                        variant="outline"
                        disabled={loading || data.meta.page >= data.meta.totalPages}
                        onClick={() => change({ page: data.meta.page + 1 })}
                    >
                        ถัดไป
                    </Button>
                </nav>
            )}

            {/* แถบอัปเดตหลายชิ้น (ขึ้นเมื่อติ๊กอย่างน้อย 1 แถว) */}
            {picked.length > 0 && (
                <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/95 p-2 shadow-lg backdrop-blur">
                    <b className="px-2 text-sm">เลือก {picked.length} ชิ้น</b>
                    {BULK.filter((b) => b.action !== "reviewed" || reviewing).map((b) => (
                        <Tip key={b.action} content={b.hint}>
                            <Button
                                size="sm"
                                variant={b.action === "void" ? "ghost" : "soft"}
                                className={b.action === "void" ? "text-destructive" : undefined}
                                disabled={pending}
                                onClick={() => void runBulk(b.action, b.label)}
                            >
                                <b.icon aria-hidden="true" /> {b.label}
                            </Button>
                        </Tip>
                    ))}
                    <Button size="sm" variant="ghost" className="ms-auto" onClick={() => setPicked([])}>
                        <X aria-hidden="true" /> ล้างที่เลือก
                    </Button>
                </div>
            )}

            <Modal
                open={take !== null}
                onOpenChange={(o) => !o && setTake(null)}
                size="sm"
                title="ดึงสต๊อกออก"
                description="ได้ไฟล์ข้อมูลของชิ้นที่จะขายก่อน และชิ้นนั้นเลิกขายบนเว็บทันที"
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setTake(null)}>
                            ยกเลิก
                        </Button>
                        <Button loading={pending} disabled={!takeOk} onClick={withdraw}>
                            ดึงออก {takeOk ? count : 0} ชิ้น
                        </Button>
                    </>
                }
            >
                <label className="flex flex-col gap-1 text-sm">
                    จำนวนชิ้น (พร้อมขาย {ready4sale} ชิ้น{ready4sale > 500 && " · ดึงได้ครั้งละ 500"})
                    <Input
                        type="number"
                        min={1}
                        max={Math.min(ready4sale, 500)}
                        value={take ?? ""}
                        onChange={(e) => setTake(e.target.value)}
                    />
                </label>
            </Modal>

            <Modal
                open={clearWord !== null}
                onOpenChange={(o) => !o && setClearWord(null)}
                size="sm"
                title={`ลบสต๊อกทั้งหมด ${unsold} ชิ้น?`}
                description={`ลบเฉพาะของ «${name}» ที่ยังไม่ขาย · ของที่ลูกค้าซื้อไปแล้วไม่ถูกแตะ`}
                footer={
                    <>
                        <Button variant="ghost" onClick={() => setClearWord(null)}>
                            ยกเลิก
                        </Button>
                        <Button
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            loading={pending}
                            disabled={clearWord?.trim() !== CLEAR_WORD}
                            onClick={clearAll}
                        >
                            ลบ {unsold} ชิ้น
                        </Button>
                    </>
                }
            >
                <label className="flex flex-col gap-1 text-sm">
                    พิมพ์คำว่า «{CLEAR_WORD}» เพื่อยืนยัน
                    <Input autoComplete="off" value={clearWord ?? ""} onChange={(e) => setClearWord(e.target.value)} />
                </label>
            </Modal>

            {editing && (
                <SetEditor
                    key={editing}
                    setId={editing}
                    fields={fields}
                    rules={rules}
                    canManage={canManage}
                    onClose={() => setEditing(null)}
                    onSaved={() => {
                        setEditing(null);
                        done();
                    }}
                />
            )}
            {notifying && <SetNotify setId={notifying} onClose={() => setNotifying(null)} />}
        </section>
    );
}
