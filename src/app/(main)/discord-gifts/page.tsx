import { Gift } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DiscordGiftBuy } from "@/components/features/products/discord-gift-buy";
import { buttonVariants } from "@/components/ui/button";
import { discordGiftApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { formatTHB } from "@/lib/validators";

export const metadata = { title: "ของตกแต่ง Discord" };

export default async function DiscordGiftPage() {
    const [catalog, actor] = await Promise.all([discordGiftApi.catalog(), getActor()]);
    if (!catalog.enabled) notFound();
    return <div className="container-page space-y-5 py-8">
        <header className="space-y-2">
            <h1 className="flex items-center gap-2 text-3xl"><Gift aria-hidden="true" />ของตกแต่ง Discord</h1>
            <p className="text-sm text-muted-foreground">รับลิงก์ Discord Gift ในประวัติคำสั่งซื้อหลังจัดส่ง</p>
        </header>
        {catalog.products.length ? <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {catalog.products.map(product => <li key={product.sku} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4">
                <div className="grid aspect-video place-items-center overflow-hidden rounded-xl bg-muted">
                    {product.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element -- ผู้ให้บริการส่งภาพจาก Discord CDN
                        <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-contain" />
                    ) : <Gift className="size-7" aria-hidden="true" />}
                </div>
                <h2 className="break-words text-lg font-semibold">{product.name}</h2>
                <div className="mt-auto flex flex-wrap items-baseline gap-2">
                    <strong className="text-xl text-primary">{formatTHB(product.sale_satang)}</strong>
                    {product.reference_satang !== null && product.reference_satang > product.sale_satang && (
                        <span className="text-xs text-muted-foreground">อ้างอิง {formatTHB(product.reference_satang)}</span>
                    )}
                </div>
                {actor ? <DiscordGiftBuy sku={product.sku} name={product.name} price={product.sale_satang} />
                    : <Link href="/login?next=%2Fdiscord-gifts" className={buttonVariants()}>เข้าสู่ระบบเพื่อซื้อ</Link>}
            </li>)}
        </ul> : <p className="rounded-xl border border-border p-4 text-sm">ยังไม่มีของตกแต่งที่เปิดขาย</p>}
    </div>;
}
