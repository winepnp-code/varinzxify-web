import { Camera } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { archiveProduct, productImageRemove } from "@/app/actions/admin";
import { ActionButton } from "@/components/features/admin/controls";
import CopyProductButton from "@/components/features/admin/copy-product-button";
import ProductEditor, {
    type ProviderOption,
    type RuleOption,
    type TemplateOption,
} from "@/components/features/admin/product-editor";
import ProductImages from "@/components/features/admin/product-images";
import FontSetup from "@/components/features/admin/font-setup";
import { adminApi, fontApi, premiumApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { publicImageUrl } from "@/lib/storage-url";

export const metadata = { title: "สินค้า" };

/**
 * สร้าง/แก้สินค้าหน้าเดียว: ข้อมูลสินค้า + รูป (ซ้าย) · ตัวเลือกสินค้า + แม่แบบ + กฎ (ขวา) → product-editor.tsx
 * แม่แบบฟอร์ม ← API /admin/premium/templates · คลังกฎ ← /admin/r/rule_sets
 */
export default async function AdminProductEdit({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await requireStaff("products.manage");
    const [product, cats, templates, rules, providers, tierRows] = await Promise.all([
        id === "new" ? Promise.resolve(null) : adminApi.product(id).catch(() => null),
        adminApi.resources("categories", { pageSize: 100 }),
        premiumApi.templates().catch(() => []),
        adminApi.resources("rule_sets", { pageSize: 100 }).catch(() => ({ items: [] })),
        // ตัวเชื่อมผู้ให้บริการ (แอปพรีเมียม ระยะ 3) ← API /admin/premium/providers
        premiumApi.providers().catch(() => [] as ProviderOption[]),
        // ประเภทใบอนุญาตฟอนต์ (ปุ่มสร้างแพ็กเกจตามสิทธิ์) ← /admin/r/font_license_tiers
        adminApi.resources("font_license_tiers", { pageSize: 50 }).catch(() => ({ items: [] })),
    ]);
    if (id !== "new" && !product) notFound();
    // ข้อมูลไฟล์ฟอนต์ (เฉพาะสินค้าฟอนต์ที่บันทึกแล้ว) → API GET /admin/fonts/products/:id
    const font = product && product.kind === "font" ? await fontApi.adminGet(id).catch(() => null) : null;
    const fontTiers = tierRows.items
        .filter((t) => t.active !== false)
        .map((t) => ({ code: String(t.code), name: String(t.name) }));
    const categories = cats.items.map((c) => ({ value: String(c.id), label: String(c.name) }));
    const ruleOptions: RuleOption[] = rules.items.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        body: String(r.body ?? ""),
        phase: String(r.phase),
        active: r.active !== false,
    }));

    return (
        <ProductEditor
            key={product ? String(product.id) : "new"}
            categories={categories}
            initial={product}
            id={product ? id : undefined}
            templates={templates as TemplateOption[]}
            rules={ruleOptions}
            providers={providers}
            fontTiers={fontTiers}
            fontPanel={font && <FontSetup productId={id} data={font} />}
            actions={
                product && (
                    <>
                        <Link
                            href={`/products/${product.slug}`}
                            className="text-sm text-primary underline-offset-4 hover:underline"
                            target="_blank"
                        >
                            ดูหน้าร้าน
                        </Link>
                        <CopyProductButton productId={id} name={String(product.name)} />
                        <ActionButton
                            action={archiveProduct.bind(null, id)}
                            label="เก็บถาวร"
                            confirm="ยืนยันเก็บถาวร"
                            done="ซ่อนจากหน้าร้านแล้ว"
                        />
                    </>
                )
            }
            images={
                product ? (
                    <ProductImages
                        productId={id}
                        images={product.images.map((im) => ({
                            ...im,
                            url: publicImageUrl(im.storage_path)!,
                            remove: productImageRemove.bind(null, im.id, id),
                        }))}
                    />
                ) : (
                    // สินค้าใหม่ยังไม่มีรหัส → บันทึกก่อนแล้วจึงอัปโหลดรูปได้
                    <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border px-4 py-8 text-center">
                        <Camera className="size-6 text-muted-foreground" aria-hidden="true" />
                        <b>กรุณาอัปโหลดรูปภาพสินค้า</b>
                        <span className="text-xs text-muted-foreground">
                            กด «บันทึกข้อมูล» ก่อน แล้วอัปโหลดรูปได้ทันที · รูปแรกเป็นรูปปก แนะนำ 1:1 (Square)
                        </span>
                    </div>
                )
            }
        />
    );
}
