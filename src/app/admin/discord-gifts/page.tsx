import Link from "next/link";

import { recheckDiscordGift, refundDiscordGift, saveDiscordKeys, saveDiscordProduct, setDiscordShopOpen, syncDiscordGifts } from "@/app/actions/discord-gifts";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { ADMIN_CARD, AdminHeader, dt, Pager, thb } from "@/components/features/admin/ui";
import { DiscordTierEditor } from "@/components/features/discord-gifts/discord-tier-editor";
import { isKind, KIND_LABELS } from "@/components/features/discord-gifts/kinds";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { discordGiftApi } from "@/lib/api/endpoints";
import { requireStaff, staffData } from "@/lib/auth";

export const metadata = { title: "ของตกแต่ง Discord" };

const STATUS: Record<string, string> = { queued: "รอส่ง", processing: "กำลังส่ง", review: "รอตรวจสอบ", succeeded: "ส่งแล้ว", refunded: "คืนเงินแล้ว" };
const REASON: Record<string, string> = {
    INSUFFICIENT_BALANCE: "เครดิตตัวแทนไม่พอ", WORKER_OFFLINE: "บอทส่งของปิดอยู่", PRODUCT_NOT_FOUND: "สินค้าเลิกขาย",
    IP_NOT_WHITELISTED: "IP ไม่อยู่ใน Whitelist", INVALID_API_KEY: "คีย์ใช้ไม่ได้", provider_connection: "ติดต่อผู้ให้บริการไม่ได้",
    provider_waiting: "ผู้ให้บริการยังไม่ส่งผล", provider_refunded: "ผู้ให้บริการคืนเครดิต", provider_not_found: "ผู้ให้บริการไม่มีบิลนี้",
    gift_link_missing: "ไม่พบลิงก์ของขวัญ",
};

/** หลังบ้านร้าน Discord → API /admin/discord-gifts (varinzxify-api/src/modules/discord-gifts/discord-gift-admin.ts) */
export default async function AdminDiscordGiftPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const params = await searchParams;
    const text = (key: string) => (typeof params[key] === "string" ? params[key] : undefined);
    const query = { q: text("q"), kind: text("kind"), page: text("page") };
    const data = await staffData("settings.manage", discordGiftApi.admin(query));
    const actor = await requireStaff("settings.manage");
    const owner = actor.roles.includes("super_admin");
    const card = `${ADMIN_CARD} space-y-3 p-4`;
    return <div className="max-w-5xl space-y-5">
        <AdminHeader title="ของตกแต่ง Discord" subtitle="เชื่อมต่อ Nethinat ตั้งราคาขาย และดูคิวส่งของขวัญ"
            actions={data.enabled && <Link href="/discord-gifts" className={buttonVariants({ variant: "outline" })}>เปิดหน้าร้าน</Link>} />

        <section aria-labelledby="discord-connection" className={card}>
            <div className="flex flex-wrap items-center gap-2">
                <h2 id="discord-connection" className="text-lg font-semibold">การเชื่อมต่อ</h2>
                <Badge tone={data.enabled ? "mint" : "neutral"}>{data.enabled ? "หน้าร้านเปิดอยู่" : "หน้าร้านปิดอยู่"}</Badge>
                <Badge tone={data.configured ? "mint" : "peach"}>{data.configured ? "ตั้งคีย์แล้ว" : "ยังไม่ได้ตั้งคีย์"}</Badge>
                {data.balance && <Badge tone={data.balance.workerOnline ? "mint" : "peach"}>{data.balance.workerOnline ? "บอทส่งของออนไลน์" : "บอทส่งของออฟไลน์"}</Badge>}
            </div>
            {data.balance ? <p className="text-sm">เครดิตตัวแทนคงเหลือ <strong>{thb(Math.round(data.balance.balance * 100))}</strong></p>
                : data.configured && <p className="text-sm text-destructive">อ่านเครดิตจากผู้ให้บริการไม่ได้ ตรวจคีย์และ IP Whitelist</p>}
            {data.balance && data.balance.balance < 65 && <p className="text-sm text-warning">เครดิตไม่พอส่งของ ลูกค้าจะยังซื้อไม่ได้จนกว่าจะเติมเครดิตที่เว็บ Nethinat (ระบบไม่หักเงินลูกค้า)</p>}
            <p className="text-sm text-muted-foreground">อัปเดตสินค้าล่าสุด {dt(data.checked_at)}</p>
            <div className="flex flex-wrap gap-2">
                {data.configured && <ActionButton action={syncDiscordGifts} label="ซิงก์สินค้า" done="อัปเดตแคตตาล็อกแล้ว" />}
                {owner && data.configured && (data.enabled
                    ? <ActionButton action={setDiscordShopOpen.bind(null, false)} label="ปิดหน้าร้าน" done="ปิดหน้าร้านแล้ว" />
                    : <ActionButton action={setDiscordShopOpen.bind(null, true)} label="เปิดหน้าร้าน" variant="default" done="เปิดหน้าร้านแล้ว" />)}
                <a href="https://decor.nethinatservice.com/?reseller=1" target="_blank" rel="noreferrer" className={buttonVariants({ size: "sm", variant: "ghost" })}>เติมเครดิตที่ Nethinat</a>
            </div>
            {owner && <details className="rounded-xl border border-border p-3">
                <summary className="cursor-pointer text-sm font-medium">{data.configured ? "เปลี่ยน API Key / Webhook" : "ใส่ API Key"}</summary>
                <div className="mt-3 space-y-2">
                    <ActionForm formAction={saveDiscordKeys} submit="บันทึกการเชื่อมต่อ" fields={[
                        { name: "api_key", label: "API Key (dg_live_…) เว้นว่าง = ใช้คีย์เดิม", type: "password", required: !data.configured },
                        { name: "webhook_secret", label: `Webhook Secret (whsec_dg_…) ไม่บังคับ · ${data.webhook_configured ? "ตั้งแล้ว" : "ยังไม่ได้ตั้ง"}`, type: "password" },
                    ]} />
                    <p className="text-xs text-muted-foreground">ไม่ตั้ง Webhook ก็ขายได้ ระบบถามผลเองเป็นรอบ · ถ้าตั้ง ให้ใส่ URL ปลายทางที่เว็บ Nethinat เป็น https://โดเมน-API/api/webhooks/discord-gift</p>
                </div>
            </details>}
        </section>

        <section aria-labelledby="discord-tiers" className={card}>
            <h2 id="discord-tiers" className="text-lg font-semibold">ราคาขายตามระดับ</h2>
            {data.tiers.length ? <DiscordTierEditor key={data.tiers.map((t) => `${t.reference_satang}:${t.sale_satang}:${t.reseller_satang}:${t.active}`).join()} tiers={data.tiers} />
                : <p className="text-sm text-muted-foreground">กดซิงก์สินค้าก่อน แล้วระดับราคาจะขึ้นที่นี่</p>}
        </section>

        <section aria-labelledby="discord-queue" className={card}>
            <h2 id="discord-queue" className="text-lg font-semibold">คิวส่งล่าสุด</h2>
            {!data.queue.length && <p className="text-sm text-muted-foreground">ยังไม่มีคำสั่งซื้อ</p>}
            <ul className="divide-y divide-border">
                {data.queue.map((item) => <li key={item.order_id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                    <Link href={`/admin/orders/${item.order_id}`} className="text-primary hover:underline">ดูคำสั่งซื้อ</Link>
                    <span>{dt(item.created_at)} · {STATUS[item.status]}{item.reason && ` · ${REASON[item.reason] ?? item.reason}`}</span>
                    {item.status === "review" && <>
                        <ActionButton action={recheckDiscordGift.bind(null, item.order_id)} label="ตรวจสถานะอีกครั้ง" done="ตรวจแล้ว" />
                        <ActionButton action={refundDiscordGift.bind(null, item.order_id)} label="คืนเงินลูกค้า" confirm="คืนเงินรายการนี้เข้ากระเป๋าลูกค้า?" done="คืนเงินแล้ว" />
                    </>}
                </li>)}
            </ul>
        </section>

        <section aria-labelledby="discord-products" className={card}>
            <h2 id="discord-products" className="text-lg font-semibold">สินค้ารายชิ้น</h2>
            <form className="flex flex-wrap gap-2">
                <Input name="q" defaultValue={query.q} aria-label="ค้นหาชื่อ ธีม หรือ SKU" placeholder="ค้นหาชื่อ ธีม หรือ SKU" className="min-w-48 flex-1" />
                <select name="kind" aria-label="หมวด" defaultValue={isKind(query.kind) ? query.kind : ""} className="h-12 rounded-md border border-input bg-card px-3 text-sm">
                    <option value="">ทุกหมวด</option>
                    {Object.entries(KIND_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <Button type="submit">ค้นหา</Button>
            </form>
            {!data.catalog.length && <p className="text-sm text-muted-foreground">ยังไม่มีสินค้าตรงกับตัวกรอง</p>}
            <ul className="grid gap-3 lg:grid-cols-2">
                {data.catalog.map((item) => <li key={item.sku} className="space-y-2 rounded-xl border border-border p-3">
                    <h3 className="font-semibold">{item.name}</h3>
                    <p className="text-xs text-muted-foreground">{KIND_LABELS[item.kind]}{item.category && ` · ${item.category}`} · {item.sku}</p>
                    <p className="text-sm">ทุน {thb(item.cost_satang)} · {item.price_satang !== null ? <strong>ปลีก {thb(item.price_satang)}{item.reseller_satang !== null && ` · ส่ง ${thb(item.reseller_satang)}`}</strong> : item.listed ? "ยังไม่ขาย" : "ผู้ให้บริการเลิกขาย"}</p>
                    <ActionForm key={`${item.active}:${item.hidden}:${item.sale_satang}`} action={saveDiscordProduct.bind(null, item.sku)} submit="บันทึก" reset={false} inline fields={[
                        { name: "mode", label: "การขาย", type: "select", defaultValue: item.hidden ? "hidden" : item.active ? "own" : "tier", options: [
                            { value: "tier", label: "ใช้ราคาตามระดับ" }, { value: "own", label: "ราคาเฉพาะชิ้นนี้" }, { value: "hidden", label: "ไม่ขายชิ้นนี้" }] },
                        { name: "price", label: "ราคาเฉพาะชิ้น (บาท)", type: "number", defaultValue: item.sale_satang === null ? "" : String(item.sale_satang / 100) },
                    ]} />
                </li>)}
            </ul>
            <Pager meta={{ page: data.page, totalPages: data.total_pages, total: data.total }} params={query} />
        </section>
    </div>;
}
