import type { Metadata } from "next";
import Link from "next/link";

import { CategoryIcon } from "@/components/ui/icon";
import { PageTitle } from "@/components/ui/states";
import { getCategories } from "@/lib/data";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "หมวดหมู่สินค้า", alternates: { canonical: "/categories" } };

const TINTS = ["bg-pastel-pink", "bg-pastel-lavender", "bg-pastel-mint", "bg-pastel-peach", "bg-pastel-sky"];

export default async function CategoriesPage() {
    // ช่องทาง "ร้านค้า" ถูกปิด (หลังบ้าน /admin/settings/channels) → 404 · หน้าสินค้าเดี่ยว /products/[slug] ยังเปิดได้ (ช่องทางอื่นใช้)
    await requireChannel("shop");
    const categories = await getCategories();
    return (
        <div className="container-page pb-10">
            <PageTitle title="หมวดหมู่สินค้า" />
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {categories.map((c, i) => (
                    <li key={c.slug}>
                        <Link
                            href={`/products?category=${c.slug}`}
                            className={`flex h-full flex-col gap-6 rounded-xl p-5 transition-transform hover:-translate-y-0.5 ${TINTS[i % TINTS.length]}`}
                        >
                            <span className="grid size-12 place-items-center rounded-2xl bg-card/80">
                                <CategoryIcon name={c.icon} className="size-6 text-primary" />
                            </span>
                            <span>
                                <span className="block font-display text-lg">{c.name}</span>
                                <span className="text-sm text-muted-foreground">{c.product_count} สินค้า</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
