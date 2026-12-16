import type { Metadata } from "next";

import { CategoryCard } from "@/components/features/products/category-card";
import { PageTitle } from "@/components/ui/states";
import { getCategories } from "@/lib/data";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "หมวดหมู่สินค้า", alternates: { canonical: "/categories" } };


export default async function CategoriesPage() {
    // ช่องทาง "ร้านค้า" ถูกปิด (หลังบ้าน /admin/settings/channels) → 404 · หน้าสินค้าเดี่ยว /products/[slug] ยังเปิดได้ (ช่องทางอื่นใช้)
    await requireChannel("shop");
    const categories = await getCategories();
    return (
        <div className="container-page pb-10">
            <PageTitle title="หมวดหมู่สินค้า" />
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {categories.map((c,i) => <li key={c.slug}><CategoryCard category={c} index={i} /></li>)}
            </ul>
        </div>
    );
}
