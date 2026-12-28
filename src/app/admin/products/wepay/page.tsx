import ProductList from "@/components/features/admin/product-list";
import type { SP } from "@/components/features/admin/ui";
import { requireTopup } from "@/lib/feature-guard";

export const metadata = { title: "สินค้า wePAY" };

/** เฉพาะสินค้าที่ส่งผ่าน wePAY → components/features/admin/product-list.tsx */
export default async function AdminWepayProducts({ searchParams }: { searchParams: SP }) {
    await requireTopup();
    return <ProductList view="wepay" searchParams={searchParams} />;
}
