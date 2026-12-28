"use client";

import { ArrowLeft, Copy, CopyCheck, Eye, Search } from "lucide-react";
import { useState, useTransition } from "react";

import { type CopyPick, loadCopyData, loadCopyOrders } from "@/app/actions/order-copy";
import { Button } from "@/components/ui/button";
import { Sheet, toast } from "@/components/ui/overlay";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyError, copyToClipboard } from "@/lib/clipboard";
import { type CopyOrder, copyText, thaiTime } from "@/lib/delivery-text";
import { canCopyOrder, copyableItems, isPremium, type OrderItem } from "@/lib/order-copy";
import { cn } from "@/lib/utils";
import type { OrderView } from "@api/modules/orders";

/**
 * คัดลอกข้อมูลสินค้าแบบหมู่ (ข้อมูลใช้งาน + กฎการใช้งาน) ← app/actions/order-copy.ts
 *   CopyOrderButton  «คัดลอกทั้งคำสั่งซื้อ» กดครั้งเดียวได้ทุกชิ้นในคำสั่งซื้อนั้น
 *   CopyOrdersSheet  «คัดลอกหลายรายการ» เลือกหลายคำสั่งซื้อ → คัดลอกทันที หรือดูข้อความก่อน
 * ใช้ใน ประวัติคำสั่งซื้อ (order-list.tsx) · สินค้าของฉัน (my-products.tsx) · /account/orders/[id]
 */
/** คำสั่งซื้อต่อครั้ง (ตรงกับ picksInput ใน app/actions/order-copy.ts) */
const MAX_ORDERS = 30;

const toPick = (o: OrderView, items: OrderItem[]): CopyPick => ({
    order_id: o.id,
    order_no: o.order_no,
    paid_at: o.paid_at,
    premium: items.filter(isPremium).map((i) => i.id),
    other: items.filter((i) => !isPremium(i)).map((i) => i.id),
});

/** ดึงข้อมูลจาก API · ไม่สำเร็จหรือว่าง = CopyError (copyToClipboard แสดงข้อความให้) */
async function fetchData(picks: CopyPick[]) {
    const res = await loadCopyData(picks);
    if (!res.ok) throw new CopyError(res.message);
    if (!res.data.some((o) => o.blocks.length)) throw new CopyError("ยังไม่มีข้อมูลให้คัดลอกในรายการนี้");
    return res.data;
}
const countBlocks = (data: CopyOrder[]) => data.reduce((n, o) => n + o.blocks.length, 0);

/** กดครั้งเดียว คัดลอกทุกชิ้นในคำสั่งซื้อนี้ พร้อมกฎการใช้งาน */
export function CopyOrderButton({ order }: { order: OrderView }) {
    const [pending, start] = useTransition();
    const items = copyableItems(order);
    if (!items.length) return null;
    return (
        <Button
            size="sm"
            className="w-fit"
            loading={pending}
            onClick={() => {
                // เรียก copyToClipboard ในจังหวะกดปุ่มเลย (iPhone ไม่ให้คัดลอกหลังรอข้อมูล)
                let n = 0;
                const text = fetchData([toPick(order, items)]).then((d) => {
                    n = countBlocks(d);
                    return copyText(d, true);
                });
                const copying = copyToClipboard(text, () => `คัดลอกทั้งคำสั่งซื้อแล้ว ${n} ชิ้น`);
                start(async () => void (await copying));
            }}
        >
            {pending ? null : <Copy aria-hidden="true" />}
            คัดลอกทั้งคำสั่งซื้อ
        </Button>
    );
}

/** ปุ่ม + แผงเลือกหลายคำสั่งซื้อ */
export function CopyOrdersSheet() {
    const [open, setOpen] = useState(false);
    const [orders, setOrders] = useState<OrderView[] | null>(null);
    const [page, setPage] = useState(1);
    const [more, setMore] = useState(false);
    const [query, setQuery] = useState("");
    /** id ของรายการ (order item) ที่ติ๊ก */
    const [picked, setPicked] = useState<Set<string>>(new Set());
    const [withRules, setWithRules] = useState(true);
    /** ข้อมูลที่ดึงมาแล้ว = กำลังดูสรุป (null = หน้าเลือกรายการ) */
    const [summary, setSummary] = useState<CopyOrder[] | null>(null);
    const [loading, startLoad] = useTransition();
    const [working, startWork] = useTransition();

    const load = (next: number) =>
        startLoad(async () => {
            const res = await loadCopyOrders(next);
            if (!res.ok) return void toast.error(res.message);
            const items = res.data.items.filter(canCopyOrder);
            setOrders((old) =>
                next === 1 ? items : [...(old ?? []), ...items.filter((o) => !old?.some((x) => x.id === o.id))],
            );
            setPage(next);
            setMore(res.data.more);
        });

    function onOpen(o: boolean) {
        setOpen(o);
        if (o) {
            // เปิดใหม่ทุกครั้ง = รายการล่าสุด ไม่ค้างข้อมูลบัญชีของรอบก่อน
            setOrders(null);
            setPicked(new Set());
            setQuery("");
            load(1);
        }
        setSummary(null);
    }

    const q = query.trim().toLowerCase();
    const shown = (orders ?? []).filter(
        (o) =>
            !q ||
            `${o.order_no} ${copyableItems(o)
                .map((i) => `${i.variant.product.name} ${i.variant.name}`)
                .join(" ")}`
                .toLowerCase()
                .includes(q),
    );
    const chosen = (orders ?? []).flatMap((o) => {
        const items = copyableItems(o).filter((i) => picked.has(i.id));
        return items.length ? [toPick(o, items)] : [];
    });
    const shownIds = shown.flatMap((o) => copyableItems(o).map((i) => i.id));
    const allShown = shownIds.length > 0 && shownIds.every((id) => picked.has(id));
    const tooMany = chosen.length > MAX_ORDERS;

    const set = (ids: string[], on: boolean) =>
        setPicked((s) => {
            const n = new Set(s);
            for (const id of ids)
                if (on) n.add(id);
                else n.delete(id);
            return n;
        });

    const text = summary ? copyText(summary, withRules) : "";

    return (
        <Sheet
            open={open}
            onOpenChange={onOpen}
            className="w-[min(100vw,480px)]"
            trigger={
                <Button variant="outline" size="sm" className="w-fit">
                    <CopyCheck aria-hidden="true" /> คัดลอกหลายรายการ
                </Button>
            }
            title={summary ? "ข้อความที่จะคัดลอก" : "คัดลอกหลายรายการ"}
            description={
                summary
                    ? `รวม ${countBlocks(summary)} ชิ้น จาก ${summary.length} คำสั่งซื้อ`
                    : "เลือกคำสั่งซื้อที่ต้องการ แล้วกดคัดลอกครั้งเดียว"
            }
            footer={
                <div className="flex flex-col gap-3">
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={withRules}
                            onChange={(e) => setWithRules(e.target.checked)}
                        />
                        รวมกฎการใช้งาน
                    </label>
                    {summary ? (
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setSummary(null)}>
                                <ArrowLeft aria-hidden="true" /> กลับ
                            </Button>
                            <Button
                                className="flex-1"
                                onClick={() => void copyToClipboard(text, `คัดลอก ${countBlocks(summary)} ชิ้นแล้ว`)}
                            >
                                <Copy aria-hidden="true" /> คัดลอกทั้งหมด
                            </Button>
                        </div>
                    ) : (
                        <>
                            {tooMany && (
                                <p className="text-sm text-destructive">เลือกได้ครั้งละไม่เกิน {MAX_ORDERS} คำสั่งซื้อ</p>
                            )}
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    disabled={!chosen.length || tooMany || working}
                                    onClick={() =>
                                        startWork(async () => {
                                            try {
                                                setSummary(await fetchData(chosen));
                                            } catch (err) {
                                                toast.error(
                                                    err instanceof CopyError
                                                        ? err.message
                                                        : "โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่",
                                                );
                                            }
                                        })
                                    }
                                >
                                    <Eye aria-hidden="true" /> ดูข้อความ
                                </Button>
                                <Button
                                    className="flex-1"
                                    loading={working}
                                    disabled={!chosen.length || tooMany}
                                    onClick={() => {
                                        let n = 0;
                                        const all = fetchData(chosen).then((d) => {
                                            n = countBlocks(d);
                                            return copyText(d, withRules);
                                        });
                                        const copying = copyToClipboard(
                                            all,
                                            () => `คัดลอก ${n} ชิ้น จาก ${chosen.length} คำสั่งซื้อแล้ว`,
                                        );
                                        startWork(async () => void (await copying));
                                    }}
                                >
                                    {working ? null : <Copy aria-hidden="true" />} คัดลอก ({chosen.length})
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            }
        >
            {summary ? (
                <pre
                    aria-label="ข้อความที่จะคัดลอก"
                    className="select-text whitespace-pre-wrap rounded-xl border border-border bg-muted/50 p-4 font-sans text-sm [overflow-wrap:anywhere]"
                >
                    {text}
                </pre>
            ) : !orders ? (
                loading ? (
                    <div className="flex flex-col gap-3" aria-label="กำลังโหลดคำสั่งซื้อ">
                        {[0, 1, 2, 3].map((n) => (
                            <Skeleton key={n} className="h-20 w-full rounded-xl" />
                        ))}
                    </div>
                ) : (
                    <Button variant="soft" size="sm" onClick={() => load(1)}>
                        ลองโหลดใหม่
                    </Button>
                )
            ) : (
                <div className="flex flex-col gap-3">
                    <label className="flex items-center gap-2 rounded-xl border border-input bg-card px-3">
                        <Search aria-hidden="true" className="size-4 text-muted-foreground" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="ค้นหาชื่อสินค้า / เลขคำสั่งซื้อ"
                            aria-label="ค้นหาคำสั่งซื้อ"
                            className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none"
                        />
                    </label>
                    {shown.length > 0 && (
                        <label className="flex items-center gap-2 px-1 text-sm font-medium">
                            <input
                                type="checkbox"
                                className="size-4 accent-primary"
                                checked={allShown}
                                onChange={(e) => set(shownIds, e.target.checked)}
                            />
                            เลือกทั้งหมด ({shown.length} คำสั่งซื้อ)
                        </label>
                    )}
                    {!shown.length && (
                        <p className="py-6 text-center text-sm text-muted-foreground">
                            {q ? "ไม่พบคำสั่งซื้อที่ค้นหา" : "ยังไม่มีสินค้าที่คัดลอกได้"}
                        </p>
                    )}
                    <ul className="flex flex-col gap-2">
                        {shown.map((o) => (
                            <OrderPick key={o.id} order={o} picked={picked} onSet={set} />
                        ))}
                    </ul>
                    {more && (
                        <Button variant="soft" size="sm" loading={loading} onClick={() => load(page + 1)}>
                            โหลดคำสั่งซื้อเก่ากว่านี้
                        </Button>
                    )}
                </div>
            )}
        </Sheet>
    );
}

/** 1 คำสั่งซื้อในแผง: ติ๊กครั้งเดียวได้ทั้งคำสั่งซื้อ · ซื้อหลายอย่างพร้อมกันเลือกแยกรายการได้ */
function OrderPick({
    order,
    picked,
    onSet,
}: {
    order: OrderView;
    picked: Set<string>;
    onSet: (ids: string[], on: boolean) => void;
}) {
    const items = copyableItems(order);
    const ids = items.map((i) => i.id);
    const count = ids.filter((id) => picked.has(id)).length;
    const name = (i: OrderItem) =>
        `${i.variant.product.name} · ${i.variant.name}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`;
    const many = items.length > 1;
    return (
        <li className={cn("rounded-xl border bg-card transition-colors", count ? "border-primary" : "border-border")}>
            <label className="flex cursor-pointer items-center gap-3 p-3.5">
                <span className="min-w-0 flex-1">
                    <span className="block font-medium [overflow-wrap:anywhere]">
                        {many ? `ซื้อพร้อมกัน ${items.length} อย่าง` : name(items[0]!)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                        {order.order_no} · {thaiTime(order.paid_at!)}
                    </span>
                </span>
                <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-primary"
                    aria-label={`เลือกคำสั่งซื้อ ${order.order_no}`}
                    checked={count === ids.length}
                    ref={(el) => {
                        if (el) el.indeterminate = count > 0 && count < ids.length;
                    }}
                    onChange={(e) => onSet(ids, e.target.checked)}
                />
            </label>
            {many && (
                <ul className="border-t border-border px-3.5 py-2">
                    {items.map((i) => (
                        <li key={i.id}>
                            <label className="flex cursor-pointer items-center gap-3 py-1.5 text-sm">
                                <span className="min-w-0 flex-1 text-muted-foreground [overflow-wrap:anywhere]">
                                    {name(i)}
                                </span>
                                <input
                                    type="checkbox"
                                    className="me-0.5 size-4 shrink-0 accent-primary"
                                    aria-label={`เลือก ${name(i)}`}
                                    checked={picked.has(i.id)}
                                    onChange={(e) => onSet([i.id], e.target.checked)}
                                />
                            </label>
                        </li>
                    ))}
                </ul>
            )}
        </li>
    );
}
