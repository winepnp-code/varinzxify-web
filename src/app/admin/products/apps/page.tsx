import ProductList from "@/components/features/admin/product-list";
import type { SP } from "@/components/features/admin/ui";

export const metadata = { title: "สินค้าแอปพรีเมียม" };

/** เฉพาะแอปพรีเมียม → components/features/admin/product-list.tsx */
export default function AdminAppProducts({ searchParams }: { searchParams: SP }) {
    return <ProductList view="apps" searchParams={searchParams} />;
}
