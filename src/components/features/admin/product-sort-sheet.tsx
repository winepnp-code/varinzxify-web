"use client";

import { ArrowDown, ArrowUp, GripVertical, ListOrdered, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { loadProductOrder, reorderProducts, resetProductOrder } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loaders/loader";
import { confirm, Sheet, toast } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

/** ค่าในช่องเลือกของกลุ่ม "สินค้าแนะนำหน้าแรก" (ส่งไป API เป็น null) */
const FEATURED = "featured";
type Item = { id: string; name: string; status: string };

/**
 * หน้าต่างจัดลำดับสินค้า (ปุ่มใน product-list.tsx) · เลือกหมวดหรือสินค้าแนะนำ → ลาก/กดลูกศร → บันทึกครั้งเดียว
 *   โหลด/บันทึก → app/actions/admin.ts → API GET /admin/products/order · POST /admin/products/reorder · /order/reset
 *   มีผลที่หน้าร้าน: หน้าหมวด (/products?category=) · แถวสินค้าแนะนำหน้าแรก · หน้าเติมเกม/มือถือ/บัตร/จ่ายบิล
 */
export default function ProductSortSheet({
    categories,
    initial,
}: {
    categories: { value: string; label: string }[];
    /** หมวดที่กรองอยู่ในตาราง → เปิดมาที่หมวดนั้นเลย */
    initial?: string;
}) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [group, setGroup] = useState("");
    const [order, setOrder] = useState<Item[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [dragging, setDragging] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    // เลือกหมวดใหม่ก่อนหมวดเก่าโหลดเสร็จ → ใช้ผลของหมวดล่าสุดเท่านั้น
    const latest = useRef(0);

    async function pick(next: string) {
        const ticket = ++latest.current;
        setGroup(next);
        setOrder(null);
        setFailed(false);
        if (!next) return;
        const res = await loadProductOrder(next === FEATURED ? null : next);
        if (ticket !== latest.current) return;
        if (res.ok) setOrder(res.data);
        else {
            setFailed(true);
            toast.error(res.message);
        }
    }

    function move(from: number, to: number) {
        if (!order || to < 0 || to >= order.length || from === to) return;
        const next = [...order];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item!);
        setOrder(next);
    }

    async function save() {
        if (!order) return;
        setSaving(true);
        const res = await reorderProducts(
            order.map((r) => r.id),
            group === FEATURED ? null : group,
        );
        setSaving(false);
        if (!toast.result(res, "บันทึกลำดับแล้ว หน้าร้านเรียงตามนี้")) return;
        setOpen(false);
        router.refresh();
    }

    /** ล้างลำดับที่จัดเองของกลุ่มนี้ แล้วโหลดรายการใหม่ให้เห็นลำดับตามยอดขายทันที */
    async function reset() {
        const ok = await confirm({
            title: "กลับไปเรียงตามยอดขาย?",
            description: "ลำดับที่จัดเองของกลุ่มนี้จะถูกล้าง กลุ่มอื่นไม่เปลี่ยน",
            confirmText: "เรียงตามยอดขาย",
        });
        if (!ok) return;
        setSaving(true);
        const res = await resetProductOrder(group === FEATURED ? null : group);
        setSaving(false);
        if (!toast.result(res, "กลับไปเรียงตามยอดขายแล้ว")) return;
        await pick(group);
        router.refresh();
    }

    return (
        <Sheet
            open={open}
            onOpenChange={(o) => {
                setOpen(o);
                if (o) void pick(categories.some((c) => c.value === initial) ? initial! : "");
            }}
            className="w-[min(94vw,480px)]"
            title="จัดลำดับสินค้า"
            description="ลากเพื่อสลับ หรือกดลูกศรขึ้น/ลง แล้วกดบันทึก"
            trigger={
                <Button variant="outline" size="sm" data-guide="products.sort">
                    <ListOrdered aria-hidden="true" /> จัดลำดับ
                </Button>
            }
            footer={
                <div className="flex w-full flex-col gap-2">
                    <Button className="w-full" loading={saving} disabled={!order || order.length < 2} onClick={save}>
                        บันทึกลำดับ
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="w-full"
                        disabled={saving || !order || order.length < 2}
                        onClick={reset}
                    >
                        <RotateCcw aria-hidden="true" /> กลับไปเรียงตามยอดขาย
                    </Button>
                </div>
            }
        >
            <label className="mb-3 flex flex-col gap-1 text-sm">
                หมวดที่จะจัดลำดับ
                <select
                    value={group}
                    disabled={saving}
                    onChange={(e) => void pick(e.target.value)}
                    className="h-11 rounded-xl border border-input bg-card px-3"
                >
                    <option value="">— เลือกหมวด —</option>
                    <option value={FEATURED}>สินค้าแนะนำ (หน้าแรก)</option>
                    {categories.map((c) => (
                        <option key={c.value} value={c.value}>
                            {c.label}
                        </option>
                    ))}
                </select>
            </label>
            {!group ? null : failed ? (
                <p className="py-6 text-center text-sm text-muted-foreground">โหลดรายการไม่ได้ เลือกหมวดใหม่อีกครั้ง</p>
            ) : !order ? (
                <div className="grid place-items-center py-8">
                    <Loader label="กำลังโหลดสินค้า" />
                </div>
            ) : order.length < 2 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    {group === FEATURED
                        ? "ตั้งสินค้าแนะนำอย่างน้อย 2 รายการก่อน (เปิดในหน้าแก้ไขสินค้า)"
                        : "หมวดนี้มีสินค้าไม่ถึง 2 รายการ"}
                </p>
            ) : (
                <>
                    <p className="mb-2 text-xs text-muted-foreground">
                        สินค้าหมดจะอยู่ท้ายหน้าร้านเสมอ · สินค้าที่เพิ่มใหม่จะขึ้นบนสุดจนกว่าจะจัดลำดับอีกครั้ง
                    </p>
                    <ol className="flex flex-col gap-1.5">
                        {order.map((r, i) => (
                            <li
                                key={r.id}
                                draggable={!saving}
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
                                <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden="true" />
                                <span className="w-6 shrink-0 text-right text-xs text-muted-foreground">{i + 1}</span>
                                <span className="min-w-0 flex-1 text-sm wrap-break-word">
                                    {r.name}
                                    {r.status === "draft" && <span className="text-xs text-muted-foreground"> · ซ่อนอยู่</span>}
                                    {r.status === "out_of_stock" && <span className="text-xs text-warning"> · สินค้าหมด</span>}
                                </span>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-9"
                                    aria-label={`เลื่อน ${r.name} ขึ้น`}
                                    disabled={saving || i === 0}
                                    onClick={() => move(i, i - 1)}
                                >
                                    <ArrowUp aria-hidden="true" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-9"
                                    aria-label={`เลื่อน ${r.name} ลง`}
                                    disabled={saving || i === order.length - 1}
                                    onClick={() => move(i, i + 1)}
                                >
                                    <ArrowDown aria-hidden="true" />
                                </Button>
                            </li>
                        ))}
                    </ol>
                </>
            )}
        </Sheet>
    );
}
