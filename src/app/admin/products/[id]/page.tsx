import Link from "next/link";
import { notFound } from "next/navigation";

import { archiveProduct, productImageRemove, toggleProduct } from "@/app/actions/admin";
import { ActionButton } from "@/components/features/admin/controls";
import ProductEditor from "@/components/features/admin/product-editor";
import ProductImages from "@/components/features/admin/product-images";
import { StatusToggle } from "@/components/features/admin/status-toggle";
import { AdminHeader } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { publicImageUrl } from "@/lib/storage-url";

export default async function AdminProductEdit({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await requireStaff("products.manage");
    const [product, cats] = await Promise.all([
        id === "new" ? Promise.resolve(null) : adminApi.product(id).catch(() => null),
        adminApi.resources("categories", { pageSize: 100 }),
    ]);
    if (id !== "new" && !product) notFound();
    const categories = cats.items.map((c) => ({ value: String(c.id), label: String(c.name) }));
    return (
        <div className="max-w-4xl">
            <AdminHeader
                title={product ? String(product.name) : "เพิ่มสินค้า"}
                actions={
                    product && (
                        <>
                            {product.status !== "archived" && (
                                <StatusToggle
                                    checked={product.status === "active" || product.status === "out_of_stock"}
                                    onToggle={toggleProduct.bind(null, id)}
                                />
                            )}
                            <Link
                                href={`/products/${product.slug}`}
                                className="text-sm text-primary underline-offset-4 hover:underline"
                                target="_blank"
                            >
                                ดูหน้าร้าน
                            </Link>
                            <ActionButton
                                action={archiveProduct.bind(null, id)}
                                label="เก็บถาวร"
                                confirm="ยืนยันเก็บถาวร"
                                done="ซ่อนจากหน้าร้านแล้ว"
                            />
                        </>
                    )
                }
            />
            <ProductEditor categories={categories} initial={product} id={product ? id : undefined} />
            {product && (
                <ProductImages
                    productId={id}
                    images={product.images.map((im) => ({
                        ...im,
                        url: publicImageUrl(im.storage_path)!,
                        remove: productImageRemove.bind(null, im.id, id),
                    }))}
                />
            )}
        </div>
    );
}
