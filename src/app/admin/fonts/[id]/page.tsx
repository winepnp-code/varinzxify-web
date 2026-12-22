import { Camera } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { productImageRemove } from "@/app/actions/admin";
import { FontDeleteButton } from "@/components/features/admin/font-delete-button";
import { FontEdit } from "@/components/features/admin/font-edit";
import FontManager from "@/components/features/admin/font-manager";
import FontSetup from "@/components/features/admin/font-setup";
import ProductImages from "@/components/features/admin/product-images";
import { AdminHeader } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { adminApi, fontApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { publicImageUrl } from "@/lib/storage-url";

export const metadata = { title: "จัดการฟอนต์" };

const LICENSE_STATUS = {
    active: { label: "ใช้งานได้", tone: "mint" },
    upgraded: { label: "อัปเกรดแล้ว", tone: "peach" },
    revoked: { label: "เพิกถอน", tone: "pink" },
} as const;

/**
 * จัดการฟอนต์หน้าเดียว: 1 ข้อมูล · 2 ราคาตามใบอนุญาต (font-manager.tsx) · 3 ไฟล์ฟอนต์ (font-setup.tsx) · รูป · ใบอนุญาตล่าสุด
 * API GET /admin/fonts/products/:id (varinzxify-api/src/modules/fonts/font.admin.ts) · ไม่ใช่ฟอนต์ = 404
 */
export default async function AdminFontEdit({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await requireStaff("products.manage");
    const [data, cats] = await Promise.all([
        fontApi.adminGet(id).catch(() => null),
        adminApi.resources("font_families", { pageSize: 100 }),
    ]);
    if (!data) notFound();
    const { product } = data;
    const families = cats.items
        .map((c) => ({ value: String(c.id), label: String(c.name) }));

    return (
        <FontEdit key={product.id} initialBundle={{ enabled: data.is_bundle, ids: data.bundle_font_ids }}>
            <AdminHeader
                title={product.name}
                subtitle={`ขายแล้ว ${product.sold_count.toLocaleString("th-TH")} · ลูกค้าซื้อแล้วได้ไฟล์ฟอนต์ + ใบอนุญาต PDF ที่คลังฟอนต์`}
                actions={
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                        <Link href="/admin/fonts" className="text-primary hover:underline">
                            ← ฟอนต์ทั้งหมด
                        </Link>
                        <Link href={`/fonts/${product.slug}`} target="_blank" className="text-primary hover:underline">
                            ดูหน้าร้าน ↗
                        </Link>
                        {product.status !== "archived" && <FontDeleteButton id={product.id} name={product.name} returnToList />}
                    </div>
                }
            />
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <FontManager
                    id={product.id}
                    initial={{ ...product, custom_prices: data.custom_prices, prices: data.prices }}
                    tiers={data.tiers}
                    families={families}
                />
                <div className="flex flex-col gap-5">
                    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
                        <h2 className="text-lg font-semibold">รูปภาพฟอนต์</h2>
                        {product.images.length === 0 && (
                            <p className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Camera className="size-4" aria-hidden="true" />
                                ไม่ใส่รูปก็ได้ หน้าร้านใช้ตัวอย่างจากไฟล์ฟอนต์แทน
                            </p>
                        )}
                        <ProductImages
                            productId={product.id}
                            images={product.images.map((im) => ({
                                ...im,
                                url: publicImageUrl(im.storage_path)!,
                                remove: productImageRemove.bind(null, im.id, product.id),
                            }))}
                        />
                    </section>
                    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
                        <header className="flex items-center justify-between gap-2">
                            <h2 className="text-lg font-semibold">ใบอนุญาตล่าสุด</h2>
                            <Link href="/admin/fonts/licenses" className="text-sm text-primary hover:underline">
                                ดูทั้งหมด →
                            </Link>
                        </header>
                        {data.licenses.length === 0 ? (
                            <p className="text-sm text-muted-foreground">ยังไม่มีลูกค้าซื้อฟอนต์นี้</p>
                        ) : (
                            <ul className="flex flex-col divide-y divide-border text-sm">
                                {data.licenses.map((l) => {
                                    const st = LICENSE_STATUS[l.status as keyof typeof LICENSE_STATUS] ?? LICENSE_STATUS.active;
                                    return (
                                        <li key={l.id} className="flex items-center justify-between gap-3 py-2">
                                            <span className="min-w-0">
                                                <Link
                                                    href={`/admin/fonts/licenses?q=${encodeURIComponent(l.license_no)}`}
                                                    className="font-mono font-semibold text-primary hover:underline"
                                                >
                                                    {l.license_no}
                                                </Link>
                                                <span className="block truncate text-xs text-muted-foreground">
                                                    {l.tier_code} · {l.email} · โหลด {l.download_count} ครั้ง
                                                </span>
                                            </span>
                                            <Badge tone={st.tone}>{st.label}</Badge>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
            {/* 3. ไฟล์ฟอนต์ (เมื่อเลือกอัปไฟล์ต่อจากหน้าสร้าง จะมาที่ #font-files) */}
            <div id="font-files" className="mt-5 scroll-mt-24">
                <FontSetup productId={product.id} data={data} />
            </div>
        </FontEdit>
    );
}
