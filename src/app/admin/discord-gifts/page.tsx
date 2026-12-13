import Link from "next/link";
import { recheckDiscordGift, saveDiscordGift, syncDiscordGifts } from "@/app/actions/discord-gifts";
import { ActionButton, ActionForm } from "@/components/features/admin/controls";
import { AdminHeader, dt, thb } from "@/components/features/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { discordGiftApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export default async function AdminDiscordGiftPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
    await requireStaff("settings.manage");
    const { q = "" } = await searchParams;
    const data = await discordGiftApi.admin(q);
    return <div className="max-w-5xl space-y-5">
        <AdminHeader title="Discord Gift" subtitle="จัดการสินค้า ราคา และคิวส่งของขวัญ" />
        <section className="space-y-2 rounded-xl border border-border bg-card p-4">
            <p>{data.enabled ? "เปิดหน้าร้านแล้ว" : "หน้าร้านปิดอยู่"} · {data.configured ? "ตั้งคีย์แล้ว" : "รอคีย์ Partner"}</p>
            {data.balance && <p>เครดิต {thb(Math.round(data.balance.balance * 100))} · {data.balance.workerOnline ? "ระบบส่งออนไลน์" : "ระบบส่งออฟไลน์"}</p>}
            {data.configured && <ActionButton action={syncDiscordGifts} label="ซิงก์สินค้า" done="อัปเดตแคตตาล็อกแล้ว" />}
        </section>
        <section className="space-y-3">
            <h2 className="font-semibold">สินค้า Discord Gift</h2>
            <form className="flex gap-2"><Input name="q" defaultValue={q} aria-label="ค้นหาชื่อหรือ SKU" placeholder="ค้นหาชื่อหรือ SKU" /><Button type="submit">ค้นหา</Button></form>
            {!data.catalog.length && <p className="text-sm text-muted-foreground">ยังไม่มีสินค้าตรงกับตัวกรอง</p>}
            <ul className="grid gap-3 lg:grid-cols-2">
                {data.catalog.map(item => <li key={item.sku} className="space-y-2 rounded-xl border border-border bg-card p-4">
                    <h3 className="font-semibold">{item.name}</h3>
                    <p className="text-xs text-muted-foreground">{item.sku} · อัปเดต {dt(item.checked_at)}</p>
                    <p className="text-sm">ต้นทุน {thb(item.cost_satang)}{item.reference_satang && ` · อ้างอิง ${thb(item.reference_satang)}`}</p>
                    <ActionForm action={saveDiscordGift.bind(null, item.sku)} submit="บันทึกราคา" reset={false} inline fields={[
                        { name: "price", label: "ราคาขาย (บาท)", required: true, defaultValue: ((item.sale_satang ?? item.suggested_satang ?? 0) / 100).toString() },
                        { name: "active", label: "เปิดขาย", type: "checkbox", defaultValue: item.active ? "1" : "" },
                    ]} />
                </li>)}
            </ul>
        </section>
        <section className="space-y-2">
            <h2 className="font-semibold">คิวล่าสุด</h2>
            <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
                {data.queue.map(item => <li key={item.order_id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                    <Link href={`/admin/orders/${item.order_id}`} className="text-primary hover:underline">{item.sku}</Link>
                    {` · ${item.status} · ตรวจ ${item.attempts} ครั้ง`}{item.reason && ` · ${item.reason}`}
                    {item.status === "review" && <ActionButton action={recheckDiscordGift.bind(null, item.order_id)} label="ตรวจสถานะอีกครั้ง" />}
                </li>)}
            </ul>
        </section>
    </div>;
}
