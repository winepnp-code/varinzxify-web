"use client";

import {
    ArrowDown,
    ArrowUp,
    ChevronRight,
    ExternalLink,
    FolderInput,
    GripVertical,
    ListOrdered,
    Pencil,
    Percent,
    Plus,
    Star,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
    createCategory,
    moveCategory,
    reorderCategories,
    setCategoryFlags,
} from "@/app/actions/categories";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Modal, Popover, Sheet, Tip, toast } from "@/components/ui/overlay";
import type { AdminCategory } from "@api/modules/categories";
import { cn } from "@/lib/utils";

/**
 * ต้นไม้หมวดหมู่หลังบ้าน (หน้า app/admin/categories/page.tsx)
 * ดูทีละระดับ + breadcrumb · เพิ่ม/ย้าย/จัดลำดับ/แนะนำ/ส่วนลด → app/actions/categories.ts → API /admin/categories
 * กติกาเดียวกับฐานข้อมูล (ตรวจซ้ำที่ฐานข้อมูลเสมอ): ซ้อนได้ 3 ชั้น · หมวดที่มีสินค้ารับหมวดย่อยไม่ได้
 */
const MAX_DEPTH = 3;

const KINDS = [
    { value: "app", label: "แอป" },
    { value: "game", label: "เกม" },
    { value: "font", label: "ฟอนต์" },
    { value: "mobile", label: "เติมเงินมือถือ" },
    { value: "card", label: "บัตรเงินสด/บัตรเกม" },
    { value: "bill", label: "จ่ายบิล" },
] as const;
type Kind = (typeof KINDS)[number]["value"];

type Row = AdminCategory;

// ---- ตัวช่วยต้นไม้ (คำนวณจากรายการแบน) ----
const byId = (rows: Row[]) => new Map(rows.map((r) => [r.id, r]));

/** หมวดแม่ไล่จากหมวดหลักลงมา (ใช้ทำ breadcrumb) */
function pathTo(rows: Row[], id: string | null): Row[] {
    const map = byId(rows);
    const out: Row[] = [];
    let cur = id ? map.get(id) : undefined;
    while (cur && out.length < 10) {
        out.unshift(cur);
        cur = cur.parent_id ? map.get(cur.parent_id) : undefined;
    }
    return out;
}

const depthOf = (rows: Row[], id: string) => pathTo(rows, id).length;

/** หมวดนี้ + ลูกหลานทุกชั้น */
function subtree(rows: Row[], id: string): Set<string> {
    const out = new Set([id]);
    let grew = true;
    while (grew) {
        grew = false;
        for (const r of rows)
            if (r.parent_id && out.has(r.parent_id) && !out.has(r.id)) {
                out.add(r.id);
                grew = true;
            }
    }
    return out;
}

/** ความสูงของกิ่ง (หมวดที่ไม่มีลูก = 1) */
function heightOf(rows: Row[], id: string): number {
    const kids = rows.filter((r) => r.parent_id === id);
    return 1 + Math.max(0, ...kids.map((k) => heightOf(rows, k.id)));
}

const childrenOf = (rows: Row[], parent: string | null) =>
    rows.filter((r) => (r.parent_id ?? null) === parent).sort((a, b) => a.sort - b.sort);

/** รายการแบนเรียงแบบต้นไม้ (หมวดหลัก → ลูก → หลาน) สำหรับเลือกปลายทางการย้าย */
function flatTree(rows: Row[], parent: string | null = null, depth = 1): { row: Row; depth: number }[] {
    return childrenOf(rows, parent).flatMap((row) => [{ row, depth }, ...flatTree(rows, row.id, depth + 1)]);
}

/** ชื่อลิงก์จากชื่อหมวด (ตัวอังกฤษ/ตัวเลขเท่านั้น ชื่อไทยล้วนให้แอดมินพิมพ์เอง) */
const slugify = (name: string) =>
    name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);

export default function CategoryTree({ rows, current }: { rows: Row[]; current: string | null }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const path = pathTo(rows, current);
    const here = current ? byId(rows).get(current) ?? null : null;
    const items = childrenOf(rows, current);

    // เพิ่มหมวดในระดับนี้ได้ไหม (เหตุผลแสดงเป็น tooltip)
    const addBlocked =
        here && here.direct_product_count > 0
            ? "หมวดนี้มีสินค้าอยู่ ย้ายสินค้าออกก่อนจึงจะเพิ่มหมวดย่อยได้"
            : path.length >= MAX_DEPTH
              ? "หมวดซ้อนกันได้ไม่เกิน 3 ชั้น"
              : null;

    /** เรียก action แล้วแจ้งผล + โหลดข้อมูลใหม่ */
    const act = (work: () => Promise<{ ok: true } | { ok: false; message: string }>, done: string) =>
        new Promise<boolean>((resolve) =>
            start(async () => {
                const ok = toast.result(await work(), done);
                if (ok) router.refresh();
                resolve(ok);
            }),
        );

    return (
        <div className="flex flex-col gap-4">
            <nav aria-label="ตำแหน่งหมวด" className="flex flex-wrap items-center gap-1 text-sm">
                <Link href="/admin/categories" className="rounded-md px-1.5 py-0.5 hover:bg-muted">
                    หมวดทั้งหมด
                </Link>
                {path.map((p, i) => (
                    <span key={p.id} className="flex items-center gap-1">
                        <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        {i === path.length - 1 ? (
                            <span aria-current="page" className="px-1.5 font-medium">
                                {p.name}
                            </span>
                        ) : (
                            <Link href={`/admin/categories?in=${p.id}`} className="rounded-md px-1.5 py-0.5 hover:bg-muted">
                                {p.name}
                            </Link>
                        )}
                    </span>
                ))}
            </nav>

            <div className="flex flex-wrap items-center gap-2">
                <CreateButton
                    key={current ?? "root"}
                    parent={here}
                    blocked={addBlocked}
                    onCreate={(input) => act(() => createCategory(input), `เพิ่มหมวด «${input.name}» แล้ว`)}
                />
                <SortSheet
                    level={items}
                    featured={rows.filter((r) => r.featured).sort((a, b) => (a.featured_sort ?? 0) - (b.featured_sort ?? 0))}
                    levelName={here?.name ?? "หมวดหลัก"}
                    onSave={(ids, featured) => act(() => reorderCategories(ids, featured), "บันทึกลำดับแล้ว")}
                />
                {here && (
                    <Link href={`/admin/r/categories/${here.id}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                        <Pencil aria-hidden="true" /> แก้หมวด «{here.name}»
                    </Link>
                )}
            </div>

            {items.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                    {here
                        ? here.direct_product_count > 0
                            ? "หมวดนี้เป็นหมวดปลายทางที่มีสินค้าอยู่แล้ว"
                            : "ยังไม่มีหมวดย่อย กด «เพิ่มหมวด» เพื่อแบ่งหมวดนี้ให้ละเอียดขึ้น"
                        : "ยังไม่มีหมวดหมู่ กด «เพิ่มหมวด» เพื่อเริ่ม"}
                </p>
            ) : (
                <ul className="flex flex-col gap-2">
                    {items.map((row, i) => (
                        <CategoryRow
                            key={row.id}
                            row={row}
                            rows={rows}
                            first={i === 0}
                            pending={pending}
                            act={act}
                        />
                    ))}
                </ul>
            )}
        </div>
    );
}

/** การ์ด 1 หมวด: เปิดดูหมวดย่อย + แนะนำ + ส่วนลด + ย้าย + แก้ไข */
function CategoryRow({
    row,
    rows,
    first,
    pending,
    act,
}: {
    row: Row;
    rows: Row[];
    first: boolean;
    pending: boolean;
    act: (work: () => Promise<{ ok: true } | { ok: false; message: string }>, done: string) => Promise<boolean>;
}) {
    const own = row.discount_percent ?? 0;
    const inherited = own === 0 && row.effective_discount > 0;
    // เข้าไปดู/เพิ่มหมวดย่อยได้เมื่อมีหมวดย่อยอยู่แล้ว หรือยังว่าง (ไม่มีสินค้า) และไม่ใช่ชั้นที่ 3
    const canEnter = row.children_count > 0 || (row.direct_product_count === 0 && depthOf(rows, row.id) < MAX_DEPTH);

    return (
        <li
            className={cn(
                "flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm sm:flex-nowrap",
                !row.active && "opacity-60",
            )}
        >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-primary">
                <CategoryIcon name={row.icon ?? null} className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
                {canEnter ? (
                    <Link href={`/admin/categories?in=${row.id}`} className="font-medium hover:underline">
                        {row.name}
                    </Link>
                ) : (
                    <span className="font-medium">{row.name}</span>
                )}
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <span>/{row.slug}</span>
                    <span>·</span>
                    <span>
                        {row.children_count > 0 ? `${row.children_count} หมวดย่อย · ` : ""}
                        {row.product_count.toLocaleString("th-TH")} สินค้า
                    </span>
                    {!row.active && <Badge tone="neutral">ซ่อนอยู่</Badge>}
                    {row.featured && <Badge tone="lavender">แนะนำ</Badge>}
                    {row.effective_discount > 0 && (
                        <Badge tone="peach">
                            -{row.effective_discount}%{inherited ? " (จากหมวดแม่)" : ""}
                        </Badge>
                    )}
                </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
                <Tip content={row.featured ? "เลิกแนะนำ" : "ตั้งเป็นหมวดแนะนำ (หน้าแรก)"}>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={row.featured ? `เลิกแนะนำ ${row.name}` : `แนะนำ ${row.name}`}
                        aria-pressed={row.featured}
                        disabled={pending}
                        data-guide={first ? "categories.featured" : undefined}
                        onClick={() =>
                            act(
                                () => setCategoryFlags(row.id, { featured: !row.featured }),
                                row.featured ? "เลิกแนะนำแล้ว" : "ตั้งเป็นหมวดแนะนำแล้ว",
                            )
                        }
                    >
                        <Star className={cn(row.featured && "fill-primary text-primary")} aria-hidden="true" />
                    </Button>
                </Tip>
                <DiscountPopover
                    row={row}
                    guide={first ? "categories.discount" : undefined}
                    onSave={(value) => act(() => setCategoryFlags(row.id, { discount_percent: value }), "บันทึกส่วนลดแล้ว")}
                />
                <MoveModal
                    row={row}
                    rows={rows}
                    guide={first ? "categories.move" : undefined}
                    onMove={(parent) => act(() => moveCategory(row.id, parent), `ย้าย «${row.name}» แล้ว`)}
                />
                <Tip content="แก้ชื่อ รูป ไอคอน และการแสดงผล">
                    <Link
                        href={`/admin/r/categories/${row.id}`}
                        aria-label={`แก้ไข ${row.name}`}
                        className={buttonVariants({ variant: "ghost", size: "icon" })}
                    >
                        <Pencil aria-hidden="true" />
                    </Link>
                </Tip>
                {row.direct_product_count > 0 && (
                    <Tip content="ดูสินค้าในหมวดนี้ที่หน้าร้าน">
                        <a
                            href={`/products?category=${row.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`ดูหน้าร้านของ ${row.name}`}
                            className={buttonVariants({ variant: "ghost", size: "icon" })}
                        >
                            <ExternalLink aria-hidden="true" />
                        </a>
                    </Tip>
                )}
            </div>
        </li>
    );
}

/** เพิ่มหมวดในระดับที่กำลังดู (ฟอร์มสั้น: ชื่อ ชื่อลิงก์ ประเภท) */
function CreateButton({
    parent,
    blocked,
    onCreate,
}: {
    parent: Row | null;
    blocked: string | null;
    onCreate: (input: { name: string; slug: string; kind: Kind; parent_id: string | null }) => Promise<boolean>;
}) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");
    const [slugTouched, setSlugTouched] = useState(false);
    const [kind, setKind] = useState<Kind>((parent?.kind as Kind) ?? "app");
    const [saving, setSaving] = useState(false);
    const slugOk = /^[a-z0-9-]{2,60}$/.test(slug);

    const button = (
        <Button size="sm" disabled={Boolean(blocked)} data-guide="categories.new">
            <Plus aria-hidden="true" /> เพิ่มหมวด{parent ? "ย่อย" : ""}
        </Button>
    );
    if (blocked)
        return (
            <Tip content={blocked}>
                <span tabIndex={0}>{button}</span>
            </Tip>
        );

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        if (!name.trim() || !slugOk) return;
        setSaving(true);
        const ok = await onCreate({ name: name.trim(), slug, kind, parent_id: parent?.id ?? null });
        setSaving(false);
        if (ok) {
            setOpen(false);
            setName("");
            setSlug("");
            setSlugTouched(false);
        }
    }

    return (
        <Modal
            open={open}
            onOpenChange={setOpen}
            trigger={button}
            title={parent ? `เพิ่มหมวดย่อยใน «${parent.name}»` : "เพิ่มหมวดหลัก"}
            description="ใส่รูปและไอคอนได้ทีหลังที่ปุ่มแก้ไข"
        >
            <form onSubmit={submit} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-sm">
                    ชื่อหมวด
                    <Input
                        value={name}
                        maxLength={60}
                        required
                        autoFocus
                        onChange={(e) => {
                            setName(e.target.value);
                            if (!slugTouched) setSlug(slugify(e.target.value));
                        }}
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    ชื่อลิงก์ (a-z 0-9 -)
                    <Input
                        value={slug}
                        maxLength={60}
                        required
                        aria-invalid={slug !== "" && !slugOk}
                        onChange={(e) => {
                            setSlugTouched(true);
                            setSlug(e.target.value.toLowerCase());
                        }}
                    />
                    <span className="text-xs text-muted-foreground">
                        ใช้ในลิงก์หน้าร้าน เช่น /products?category={slug || "game-mobile"}
                    </span>
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    ประเภท
                    <select
                        value={kind}
                        onChange={(e) => setKind(e.target.value as Kind)}
                        className="h-11 rounded-xl border border-input bg-card px-3"
                    >
                        {KINDS.map((k) => (
                            <option key={k.value} value={k.value}>
                                {k.label}
                            </option>
                        ))}
                    </select>
                </label>
                <Button type="submit" loading={saving} disabled={!name.trim() || !slugOk}>
                    เพิ่มหมวด
                </Button>
            </form>
        </Modal>
    );
}

/** ตั้งส่วนลดทั้งหมวด 0–90% (0 = ไม่ลด หรือใช้ของหมวดแม่) */
function DiscountPopover({
    row,
    guide,
    onSave,
}: {
    row: Row;
    guide?: string;
    onSave: (value: number) => Promise<boolean>;
}) {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(String(row.discount_percent ?? 0));
    const [saving, setSaving] = useState(false);
    const n = Number(value);
    const valid = Number.isInteger(n) && n >= 0 && n <= 90;

    return (
        <Popover
            open={open}
            onOpenChange={setOpen}
            label={`ส่วนลดหมวด ${row.name}`}
            trigger={
                <Button variant="ghost" size="icon" aria-label={`ส่วนลดหมวด ${row.name}`} data-guide={guide}>
                    <Percent aria-hidden="true" />
                </Button>
            }
        >
            <form
                className="flex w-64 flex-col gap-2 text-sm"
                onSubmit={async (e) => {
                    e.preventDefault();
                    if (!valid) return;
                    setSaving(true);
                    if (await onSave(n)) setOpen(false);
                    setSaving(false);
                }}
            >
                <label className="flex flex-col gap-1">
                    ส่วนลดทั้งหมวด (%)
                    <Input
                        type="number"
                        min={0}
                        max={90}
                        inputMode="numeric"
                        value={value}
                        aria-invalid={!valid}
                        onChange={(e) => setValue(e.target.value)}
                    />
                </label>
                <p className="text-xs text-muted-foreground">
                    ใช้กับหมวดย่อยด้วย · ไม่รวมเติมเกม wePAY และแอปพรีเมียม · ถ้ามีราคาล้างสต๊อก ระบบใช้ราคาที่ถูกกว่า
                </p>
                <Button type="submit" size="sm" loading={saving} disabled={!valid}>
                    บันทึก
                </Button>
            </form>
        </Popover>
    );
}

/** ย้ายหมวด: เลือกปลายทางจากต้นไม้ · ปลายทางที่ย้ายไปไม่ได้แสดงเหตุผลไว้ */
function MoveModal({
    row,
    rows,
    guide,
    onMove,
}: {
    row: Row;
    rows: Row[];
    guide?: string;
    onMove: (parent: string | null) => Promise<boolean>;
}) {
    const [open, setOpen] = useState(false);
    const [saving, setSaving] = useState<string | null>(null);
    const mine = subtree(rows, row.id);
    const height = heightOf(rows, row.id);

    /** เหตุผลที่ย้ายไปไว้ใต้ target ไม่ได้ (null = ย้ายได้) */
    function blockedReason(target: Row, depth: number): string | null {
        if (mine.has(target.id)) return target.id === row.id ? "หมวดนี้เอง" : "อยู่ใต้หมวดนี้";
        if (target.id === row.parent_id) return "อยู่ที่นี่แล้ว";
        if (target.direct_product_count > 0) return "มีสินค้าอยู่";
        if (depth + height > MAX_DEPTH) return "จะลึกเกิน 3 ชั้น";
        return null;
    }

    async function go(parent: string | null) {
        setSaving(parent ?? "root");
        const ok = await onMove(parent);
        setSaving(null);
        if (ok) setOpen(false);
    }

    return (
        <Modal
            open={open}
            onOpenChange={setOpen}
            title={`ย้าย «${row.name}»`}
            description={row.children_count > 0 ? "หมวดย่อยทั้งหมดจะย้ายตามไปด้วย" : "เลือกหมวดที่จะย้ายไปอยู่ข้างใน"}
            trigger={
                <Button variant="ghost" size="icon" aria-label={`ย้าย ${row.name}`} data-guide={guide}>
                    <FolderInput aria-hidden="true" />
                </Button>
            }
        >
            <ul className="flex max-h-[60dvh] flex-col gap-1 overflow-y-auto">
                <li>
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                        disabled={row.parent_id === null || Boolean(saving)}
                        loading={saving === "root"}
                        onClick={() => go(null)}
                    >
                        ตั้งเป็นหมวดหลัก{row.parent_id === null ? " (อยู่แล้ว)" : ""}
                    </Button>
                </li>
                {flatTree(rows).map(({ row: target, depth }) => {
                    const reason = blockedReason(target, depth);
                    return (
                        <li key={target.id} style={{ paddingInlineStart: `${(depth - 1) * 1.25}rem` }}>
                            <button
                                type="button"
                                disabled={Boolean(reason) || Boolean(saving)}
                                onClick={() => go(target.id)}
                                className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span className="truncate">{target.name}</span>
                                <span className="shrink-0 text-xs text-muted-foreground">
                                    {saving === target.id ? "กำลังย้าย…" : reason ?? "ย้ายมาที่นี่"}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </Modal>
    );
}

/** จัดลำดับ: ในระดับที่กำลังดู หรือกลุ่มหมวดแนะนำ · ลากหรือกดขึ้น/ลง แล้วบันทึกครั้งเดียว */
function SortSheet({
    level,
    featured,
    levelName,
    onSave,
}: {
    level: Row[];
    featured: Row[];
    levelName: string;
    onSave: (ids: string[], featured: boolean) => Promise<boolean>;
}) {
    const [open, setOpen] = useState(false);
    const [group, setGroup] = useState<"level" | "featured">("level");
    const [order, setOrder] = useState<Row[]>(level);
    const [dragging, setDragging] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);

    function pick(next: "level" | "featured") {
        setGroup(next);
        setOrder(next === "level" ? level : featured);
    }
    function move(from: number, to: number) {
        if (to < 0 || to >= order.length || from === to) return;
        const next = [...order];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item!);
        setOrder(next);
    }

    return (
        <Sheet
            open={open}
            onOpenChange={(o) => {
                setOpen(o);
                if (o) pick("level");
            }}
            title="จัดลำดับหมวด"
            description="ลากเพื่อสลับ หรือกดลูกศรขึ้น/ลง แล้วกดบันทึก"
            trigger={
                <Button variant="outline" size="sm" data-guide="categories.sort">
                    <ListOrdered aria-hidden="true" /> จัดลำดับ
                </Button>
            }
            footer={
                <Button
                    className="w-full"
                    loading={saving}
                    disabled={order.length < 2}
                    onClick={async () => {
                        setSaving(true);
                        const ok = await onSave(
                            order.map((r) => r.id),
                            group === "featured",
                        );
                        setSaving(false);
                        if (ok) setOpen(false);
                    }}
                >
                    บันทึกลำดับ
                </Button>
            }
        >
            <div role="tablist" aria-label="กลุ่มที่จะจัดลำดับ" className="mb-3 flex gap-2">
                {(
                    [
                        ["level", `ใน${levelName === "หมวดหลัก" ? "หมวดหลัก" : ` «${levelName}»`}`],
                        ["featured", "หมวดแนะนำ (หน้าแรก)"],
                    ] as const
                ).map(([key, label]) => (
                    <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={group === key}
                        onClick={() => pick(key)}
                        className={cn(
                            "rounded-full px-3 py-1.5 text-sm",
                            group === key ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70",
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
            {order.length < 2 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    {group === "featured" ? "ตั้งหมวดแนะนำอย่างน้อย 2 หมวดก่อน (กดรูปดาว)" : "มีหมวดในระดับนี้ไม่ถึง 2 หมวด"}
                </p>
            ) : (
                <ol className="flex flex-col gap-1.5">
                    {order.map((r, i) => (
                        <li
                            key={r.id}
                            draggable
                            onDragStart={() => setDragging(i)}
                            onDragOver={(e) => {
                                e.preventDefault();
                                if (dragging !== null && dragging !== i) {
                                    move(dragging, i);
                                    setDragging(i);
                                }
                            }}
                            onDragEnd={() => setDragging(null)}
                            className={cn(
                                "flex items-center gap-2 rounded-xl border border-border bg-card px-2 py-1.5",
                                dragging === i && "ring-2 ring-primary",
                            )}
                        >
                            <GripVertical className="size-4 cursor-grab text-muted-foreground" aria-hidden="true" />
                            <span className="w-6 text-right text-xs text-muted-foreground">{i + 1}</span>
                            <span className="min-w-0 flex-1 truncate text-sm">{r.name}</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-9"
                                aria-label={`เลื่อน ${r.name} ขึ้น`}
                                disabled={i === 0}
                                onClick={() => move(i, i - 1)}
                            >
                                <ArrowUp aria-hidden="true" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-9"
                                aria-label={`เลื่อน ${r.name} ลง`}
                                disabled={i === order.length - 1}
                                onClick={() => move(i, i + 1)}
                            >
                                <ArrowDown aria-hidden="true" />
                            </Button>
                        </li>
                    ))}
                </ol>
            )}
        </Sheet>
    );
}
