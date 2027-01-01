"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

import { testNethinatConnection } from "@/app/actions/admin";
import { lookupLineSticker, recheckLineSticker, saveLineSticker, saveLineStickerMarkup, saveLineStickerPlannedPrice } from "@/app/actions/line-stickers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/overlay";
import type { adminApi } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";

type Data = Awaited<ReturnType<typeof adminApi.lineStickers>>;
type Product = Data["products"][number];
const STATUS: Record<string, string> = { queued: "รอส่ง", processing: "กำลังส่ง", succeeded: "ส่งแล้ว", refunded: "คืนเงินแล้ว", review: "รอตรวจสอบ" };

const satang = (value: FormDataEntryValue | null) => value ? Math.round(Number(value) * 100) : null;

export function LineStickerAdmin({ data, view, initialProduct, selectedCode, focusedCoins, canRefresh, canRecheckOrders }: {
    data: Data; view: "rates" | "products" | "orders"; initialProduct: Product | null; selectedCode?: string;
    focusedCoins?: number; canRefresh: boolean; canRecheckOrders: boolean;
}) {
    const router = useRouter();
    const [editing, setEditing] = useState<Product | null>(initialProduct);
    const [formRevision, setFormRevision] = useState(0);
    const [busy, start] = useTransition();
    const missingRate = focusedCoins && !data.rates.some((rate) => rate.coins === focusedCoins) ? focusedCoins : null;
    const rates = missingRate ? [...data.rates, { coins: missingRate, cost_satang: null, retail_markup_satang: null,
        reseller_markup_satang: null, checked_at: null, previous_cost_satang: null, cost_changed_at: null,
        pending_retail_satang: null, pending_reseller_satang: null }].sort((a, b) => a.coins - b.coins) : data.rates;

    function saveProduct(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const node = event.currentTarget;
        start(async () => {
            const result = await saveLineSticker({
                product: String(form.get("product")), name: String(form.get("name")), coins: Number(form.get("coins")),
                image_url: String(form.get("image_url") || "").trim() || null, active: form.has("active"),
                linked_catalog: editing?.linked_catalog ?? false,
            });
            toast.result(result, "บันทึกสติกเกอร์แล้ว");
            if (result.ok) { setEditing(null); node.reset(); router.refresh(); }
        });
    }

    // ผู้ดูแลกรอกราคาขายเต็ม → หักทุนล่าสุดเป็นยอดบวก แล้วส่งให้ API เดิม (PUT /admin/line-stickers/markup)
    // ราคาตัวแทนว่าง = ใช้ราคาปลีก · ราคาปลีกว่าง = ปิดขายระดับเหรียญนี้
    function saveMarkup(event: FormEvent<HTMLFormElement>, cost: number) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const retail = satang(form.get("retail"));
        const reseller = satang(form.get("reseller"));
        if ((retail !== null && retail < cost) || (reseller !== null && reseller < cost)) {
            toast.error(`ราคาขายต้องไม่ต่ำกว่าทุน ${formatTHB(cost)}`);
            return;
        }
        if (reseller !== null && (retail === null || reseller > retail)) {
            toast.error("ราคาตัวแทนต้องไม่เกินราคาปลีก");
            return;
        }
        start(async () => {
            const result = await saveLineStickerMarkup({ coins: Number(form.get("coins")),
                retail_markup_satang: retail === null ? null : retail - cost,
                reseller_markup_satang: reseller === null ? null : reseller - cost });
            toast.result(result, "บันทึกราคาขายแล้ว");
            if (result.ok) router.refresh();
        });
    }

    function savePlannedPrice(event: FormEvent<HTMLFormElement>, coins: number) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        start(async () => {
            const result = await saveLineStickerPlannedPrice({
                coins,
                pending_retail_satang: satang(form.get("retail")),
                pending_reseller_satang: satang(form.get("reseller")),
            });
            toast.result(result, "ตั้งราคาขายล่วงหน้าแล้ว");
            if (result.ok) router.refresh();
        });
    }

    return (
        <div className="min-w-0">
            {view === "products" && <section className="space-y-4 rounded-2xl border border-border bg-card p-4">
                <h2 className="text-lg">{editing ? "แก้ไขสติกเกอร์" : "เพิ่มสติกเกอร์"}</h2>
                {selectedCode && !initialProduct && <p className="text-sm text-muted-foreground">ยังดึงข้อมูลรหัสนี้ไม่ได้ กดดึงข้อมูลจาก Nethinat เพื่อตรวจอีกครั้ง</p>}
                <form key={`${editing?.product_code ?? "new"}-${formRevision}`} className="grid gap-3" onSubmit={saveProduct}>
                    <label className="space-y-1 text-sm"><span>รหัสสติกเกอร์หรือลิงก์ LINE Store</span>
                        <Input name="product" required maxLength={500} defaultValue={editing?.product_code ?? selectedCode} readOnly={Boolean(editing)} />
                    </label>
                    <div>
                        <Button type="button" size="sm" variant="outline" loading={busy} onClick={(event) => {
                            const node = event.currentTarget.form;
                            if (!node) return;
                            const code = String(new FormData(node).get("product") ?? "");
                            start(async () => {
                                const result = await lookupLineSticker(code);
                                if (!result.ok) { toast.error(result.message); return; }
                                setEditing({ ...result.data, linked_catalog: true, active: editing?.active ?? false, catalog_auto: editing?.catalog_auto ?? false });
                                setFormRevision((version) => version + 1);
                            });
                        }}>ดึงข้อมูลจาก Nethinat</Button>
                    </div>
                    <label className="space-y-1 text-sm"><span>ชื่อสินค้า</span>
                        <Input name="name" required maxLength={120} defaultValue={editing?.name} />
                    </label>
                    <label className="space-y-1 text-sm"><span>จำนวนเหรียญที่ตรวจสอบแล้ว</span>
                        <Input name="coins" type="number" min={1} max={999999} required defaultValue={editing?.coins} />
                    </label>
                    <label className="space-y-1 text-sm"><span>ลิงก์รูปจาก LINE CDN (ถ้ามี)</span>
                        <Input name="image_url" type="url" maxLength={500} defaultValue={editing?.image_url ?? ""} placeholder="https://stickershop.line-scdn.net/…" />
                    </label>
                    <label className="flex items-start gap-2 text-sm"><input className="mt-1" name="active" type="checkbox" defaultChecked={editing?.active ?? false} /> ยืนยันจำนวนเหรียญและว่าส่งเป็นของขวัญได้ แล้วเปิดขาย</label>
                    <div className="flex flex-wrap gap-2">
                        <Button type="submit" loading={busy}>บันทึกสินค้า</Button>
                        {editing && <Button type="button" variant="outline" onClick={() => setEditing(null)}>ยกเลิก</Button>}
                    </div>
                </form>
                <ul className="divide-y divide-border">
                    {data.products.map((product) => (
                        <li key={product.product_code} className="flex items-center justify-between gap-2 py-2 text-sm">
                            <span className="min-w-0 break-words">{product.name} · {product.coins} เหรียญ · {product.catalog_auto ? "จากแคตตาล็อก" : product.active ? "เผยแพร่" : "แบบร่าง"}</span>
                            <Button size="sm" variant="outline" type="button" onClick={() => setEditing(product)}>แก้ไข</Button>
                        </li>
                    ))}
                </ul>
            </section>}
            {view === "rates" && <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">ราคาขายตามจำนวนเหรียญ</h2>
                    {canRefresh && <Button type="button" variant="outline" size="sm" loading={busy} onClick={() => start(async () => {
                        const result = await testNethinatConnection();
                        toast.result(result, result.ok && !result.data.rates.length ? "เชื่อมต่อสำเร็จ · ไม่มีเรทใหม่" : "อัปเดตต้นทุนแล้ว");
                        if (result.ok) router.refresh();
                    })}>อัปเดตต้นทุนจาก Nethinat</Button>}
                </div>
                <p className="text-sm text-muted-foreground">กรอกราคาขายเต็มที่ลูกค้าจ่าย (รวมทุนแล้ว) ระบบเก็บเป็นกำไรต่อชุด ถ้าทุนจาก Nethinat เปลี่ยน ราคาขายจะขยับตามทุนโดยกำไรเท่าเดิม เว้นราคาตัวแทนว่างเพื่อใช้ราคาปลีก</p>
                {!rates.length && <p className="text-sm text-muted-foreground">อัปเดตต้นทุนจาก Nethinat เพื่อโหลดระดับเหรียญ</p>}
                {rates.map((rate) => (
                    <div key={rate.coins} id={`line-rate-${rate.coins}`} role="group" aria-label={`${rate.coins} เหรียญ`}
                        className="scroll-mt-24 space-y-2 border-t border-border p-2 target:rounded-lg target:bg-primary/5 target:ring-1 target:ring-primary/40">
                        <p className="text-sm font-medium">{rate.coins} เหรียญ · ต้นทุน {rate.cost_satang === null ? "รอเรท" : formatTHB(rate.cost_satang)}</p>
                        {rate.cost_satang !== null && rate.retail_markup_satang !== null && (
                            <p className="text-xs text-muted-foreground">ขายอยู่ · ปลีก {formatTHB(rate.cost_satang + rate.retail_markup_satang)} (กำไร {formatTHB(rate.retail_markup_satang)}) · ตัวแทน {formatTHB(rate.cost_satang + (rate.reseller_markup_satang ?? rate.retail_markup_satang))} (กำไร {formatTHB(rate.reseller_markup_satang ?? rate.retail_markup_satang)})</p>
                        )}
                        {rate.previous_cost_satang != null && rate.previous_cost_satang !== rate.cost_satang && rate.cost_changed_at && (
                            <p className="text-xs text-primary">ทุนเปลี่ยนจาก {formatTHB(rate.previous_cost_satang)} เป็น {rate.cost_satang === null ? "รอเรทใหม่" : formatTHB(rate.cost_satang)} · {new Intl.DateTimeFormat("th-TH", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" }).format(new Date(rate.cost_changed_at))}</p>
                        )}
                        {rate.pending_retail_satang != null && rate.pending_reseller_satang != null && (
                            <p className="text-xs text-muted-foreground">รอทุนที่รองรับราคาที่ตั้งไว้ · ปลีก {formatTHB(rate.pending_retail_satang)} · ตัวแทน {formatTHB(rate.pending_reseller_satang)}</p>
                        )}
                        {/* กรอกราคาเต็ม ต้องรู้ทุนก่อน · ยังไม่มีทุน = ใช้ "ตั้งราคาขายล่วงหน้า" ด้านล่าง */}
                        {rate.cost_satang !== null ? (() => {
                            const cost = rate.cost_satang;
                            return (
                                <form key={`${cost}:${rate.retail_markup_satang}:${rate.reseller_markup_satang}`} className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" onSubmit={(event) => saveMarkup(event, cost)}>
                                    <input type="hidden" name="coins" value={rate.coins} />
                                    <label className="space-y-1 text-xs"><span>ราคาปลีก (บาท)</span>
                                        <Input name="retail" type="number" min={cost / 100} max={(cost + 100_000) / 100} step="0.01"
                                            defaultValue={rate.retail_markup_satang === null ? "" : (cost + rate.retail_markup_satang) / 100} />
                                    </label>
                                    <label className="space-y-1 text-xs"><span>ราคาตัวแทน (บาท)</span>
                                        <Input name="reseller" type="number" min={cost / 100} max={(cost + 100_000) / 100} step="0.01"
                                            defaultValue={rate.reseller_markup_satang === null ? "" : (cost + rate.reseller_markup_satang) / 100} />
                                    </label>
                                    <Button size="sm" type="submit" loading={busy}>บันทึก</Button>
                                </form>
                            );
                        })() : <p className="text-xs text-muted-foreground">ยังไม่มีทุนของระดับนี้ ใช้ "ตั้งราคาขายล่วงหน้า" ด้านล่าง</p>}
                        <details className="rounded-lg border border-border p-3 text-sm">
                            <summary className="cursor-pointer font-medium">ตั้งราคาขายล่วงหน้า</summary>
                            <p className="my-2 text-xs text-muted-foreground">ระบบพักการขายระดับเหรียญนี้จนกว่าจะได้ต้นทุนที่รองรับราคาที่ตั้งไว้</p>
                            <form key={`${rate.pending_retail_satang}:${rate.pending_reseller_satang}`} className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" onSubmit={(event) => savePlannedPrice(event, rate.coins)}>
                                <label className="space-y-1 text-xs"><span>ราคาปลีก (บาท)</span>
                                    <Input name="retail" type="number" min={0.01} max={1000000} step="0.01" required defaultValue={rate.pending_retail_satang == null ? "" : rate.pending_retail_satang / 100} />
                                </label>
                                <label className="space-y-1 text-xs"><span>ราคาตัวแทน (บาท)</span>
                                    <Input name="reseller" type="number" min={0.01} max={1000000} step="0.01" required defaultValue={rate.pending_reseller_satang == null ? "" : rate.pending_reseller_satang / 100} />
                                </label>
                                <Button size="sm" type="submit" loading={busy}>ตั้งราคา</Button>
                            </form>
                        </details>
                    </div>
                ))}
            </section>}
            {view === "orders" && <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <h2 className="text-lg">การส่งล่าสุด</h2>
                {!data.deliveries.length && <p className="text-sm text-muted-foreground">ยังไม่มีคำสั่งซื้อ</p>}
                <ul className="divide-y divide-border">
                    {data.deliveries.map((delivery) => (
                        <li key={delivery.order_id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                            <div>
                                <Link className="text-primary hover:underline" href={`/admin/orders/${delivery.order_id}`}>ดูคำสั่งซื้อ</Link>
                                {" · "}{STATUS[delivery.status]}{delivery.partner_order_no && ` · ${delivery.partner_order_no}`}
                                {delivery.note && <p className="text-muted-foreground">{delivery.note}</p>}
                            </div>
                            {delivery.status === "review" && canRecheckOrders && <Button size="sm" type="button" variant="outline" loading={busy} onClick={() => start(async () => {
                                const result = await recheckLineSticker(delivery.order_id);
                                toast.result(result, "เข้าคิวตรวจสถานะแล้ว");
                                if (result.ok) router.refresh();
                            })}>ตรวจอีกครั้ง</Button>}
                        </li>
                    ))}
                </ul>
            </section>}
        </div>
    );
}
