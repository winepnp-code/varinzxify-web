import ProductList from "@/components/features/admin/product-list";
import type { SP } from "@/components/features/admin/ui";

export const metadata = { title: "สินค้าทั้งหมด" };

/** สินค้าทุกประเภท (ยกเว้นฟอนต์) → components/features/admin/product-list.tsx */
export default function AdminProducts({ searchParams }: { searchParams: SP }) {
    return <ProductList view="all" searchParams={searchParams} />;
}
