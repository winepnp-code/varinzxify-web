import Link from "next/link";
import { notFound } from "next/navigation";

import { DiscordFilters } from "@/components/features/discord-gifts/discord-filters";
import { DiscordGiftShop } from "@/components/features/discord-gifts/discord-gift-shop";
import { isKind, KIND_LABELS } from "@/components/features/discord-gifts/kinds";
import { Badge } from "@/components/ui/badge";
import { DiscordIcon } from "@/components/ui/brand-icons";
import { buttonVariants } from "@/components/ui/button";
import { accountApi, discordGiftApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";

export const metadata = {
    title: "ของตกแต่ง Discord",
    description: "กรอบโปรไฟล์ เอฟเฟกต์ ป้ายชื่อ และชุดบันเดิล Discord ลองสวมก่อนซื้อ รับเป็นลิงก์ของขวัญ",
    alternates: { canonical: "/discord-gifts" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** ร้านของตกแต่ง Discord → API GET /discord-gifts (varinzxify-api/src/modules/discord-gifts) · เปิด/ปิดที่ /admin/discord-gifts */
export default async function DiscordGiftPage({ searchParams }: { searchParams: SearchParams }) {
    const params = await searchParams;
    const text = (key: string) => (typeof params[key] === "string" ? params[key].trim().slice(0, 130) : "") || undefined;
    const requestedKind = text("kind");
    const kind = isKind(requestedKind) ? requestedKind : undefined;
    const query = { kind, category: text("category"), q: text("q"), sort: text("sort"), page: text("page") };
    // ลิงก์แชร์ชุดจากห้องลองสวม: ?try=sku,sku (ไม่เกิน 5 ชิ้น)
    const tryText = text("try") ?? "";
    const trySkus = /^\d{1,24}(,\d{1,24}){0,4}$/.test(tryText) ? [...new Set(tryText.split(","))] : [];
    const [catalog, shared, balance] = await Promise.all([
        discordGiftApi.catalog(query),
        trySkus.length ? discordGiftApi.catalog({ skus: trySkus.join(",") }).then((result) => result.products) : [],
        getActor().then(async (actor) => (actor ? (await accountApi.profile()).balance_satang : null)),
    ]);
    if (!catalog.enabled) notFound();

    const href = (change: Partial<typeof query>) => {
        const next = Object.entries({ ...query, ...change }).filter((entry): entry is [string, string] => Boolean(entry[1]) && entry.join() !== "page,1");
        return next.length ? `/discord-gifts?${new URLSearchParams(next)}` : "/discord-gifts";
    };
    const { page, total_pages: totalPages } = catalog;
    const tabs = [[undefined, "ทั้งหมด"], ...Object.entries(KIND_LABELS)] as [typeof kind, string][];

    return (
        <div className="container-page space-y-6 pb-14 pt-6">
            <header className="space-y-4 rounded-3xl border border-border bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="flex items-center gap-3 text-3xl sm:text-4xl"><DiscordIcon className="size-8 text-primary" aria-hidden="true" />ของตกแต่ง Discord</h1>
                    <div className="flex flex-wrap items-center gap-2">
                        {catalog.reseller && <Badge tone="mint">ราคาตัวแทน</Badge>}
                        {catalog.delivery_online !== null && (
                            <Badge tone={catalog.delivery_online ? "mint" : "peach"}>{catalog.delivery_online ? "พร้อมส่งของอัตโนมัติ" : "หยุดส่งของชั่วคราว"}</Badge>
                        )}
                    </div>
                </div>
                <p className="text-sm text-muted-foreground">ลองสวมก่อนซื้อ จ่ายจากกระเป๋า แล้วรับลิงก์ของขวัญ discord.gift ไปกดรับในบัญชีของคุณเอง ไม่ต้องให้รหัสผ่าน</p>
                <nav aria-label="หมวดของตกแต่ง Discord" className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-muted/45 px-2">
                    {tabs.map(([key, label]) => (
                        <Link key={label} href={href({ kind: key, category: undefined, page: undefined })} prefetch={false} aria-current={key === kind ? "page" : undefined}
                            className="inline-flex min-h-12 shrink-0 items-center whitespace-nowrap border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary sm:px-4">
                            {label}
                        </Link>
                    ))}
                </nav>
                <DiscordFilters key={href({ page: undefined })} kind={kind} q={query.q ?? ""} category={query.category} sort={query.sort ?? "new"} categories={catalog.categories} />
            </header>
            {catalog.products.length ? (
                <>
                    <p className="text-sm text-muted-foreground">{catalog.total.toLocaleString("th-TH")} รายการ</p>
                    {shared.length < trySkus.length && (
                        <p role="status" className="rounded-xl border border-border bg-card p-3 text-sm">ของในลิงก์นี้ {trySkus.length - shared.length} ชิ้นไม่มีขายแล้ว</p>
                    )}
                    <DiscordGiftShop products={catalog.products} shared={shared} balance={balance} loginHref={`/login?next=${encodeURIComponent(href({}))}`} />
                </>
            ) : (
                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 text-sm">
                    <p>{query.q || query.category || page > 1 ? "ไม่พบของตกแต่งที่ตรงกับที่ค้นหา" : "ยังไม่มีของตกแต่งที่เปิดขายในหมวดนี้"}</p>
                    <Link href="/discord-gifts" className="text-primary hover:underline">ดูทั้งหมด</Link>
                </div>
            )}
            {totalPages > 1 && (
                <nav aria-label="แบ่งหน้าของตกแต่ง Discord" className="flex items-center justify-center gap-3">
                    {page > 1 && <Link prefetch={false} className={buttonVariants({ variant: "outline" })} href={href({ page: String(Math.min(page - 1, totalPages)) })}>หน้าก่อน</Link>}
                    <span className="text-sm text-muted-foreground">หน้า {page}/{totalPages}</span>
                    {page < totalPages && <Link prefetch={false} className={buttonVariants({ variant: "outline" })} href={href({ page: String(page + 1) })}>หน้าถัดไป</Link>}
                </nav>
            )}
        </div>
    );
}
