import "server-only";

import { cache } from "react";

import { ApiError } from "@/lib/api/client";
import { storefrontApi } from "@/lib/api/endpoints";
import {
    demoCategories,
    demoActivity,
    demoContent,
    demoProduct,
    demoProducts,
    demoReviews,
    demoSections,
    demoSettings,
} from "@/lib/demo";
import { isSupabaseConfigured } from "@/lib/env";

/**
 * Storefront data for Server Components, fetched from the API. No business logic here.
 * Supabase not configured = demo mode: sample data, no ordering.
 */
export const demoMode = !isSupabaseConfigured;

export const getSettings = cache(() => (demoMode ? Promise.resolve(demoSettings) : storefrontApi.settings()));
export const getSections = cache(() => (demoMode ? Promise.resolve(demoSections) : storefrontApi.sections()));
export type ActivityItem = Awaited<ReturnType<typeof storefrontApi.activity>>[number];
export const getActivity = cache((limit: number = 20): Promise<ActivityItem[]> =>
    demoMode ? Promise.resolve(demoActivity()) : storefrontApi.activity(limit).catch(() => []),
);
export const getStats = cache(() =>
    demoMode
        ? Promise.resolve({ members: 1280, products: 42, in_stock: 356, sold: 9870 })
        : storefrontApi.stats().catch(() => null),
);
export const getContent = cache(() => (demoMode ? Promise.resolve(demoContent) : storefrontApi.content()));
export const getCategories = cache(() => (demoMode ? Promise.resolve(demoCategories) : storefrontApi.categories()));

export const getHomeShelves = cache(() =>
    demoMode
        ? Promise.resolve({
              featured: demoProducts.filter((p) => p.is_featured),
              bestSellers: demoProducts,
              newArrivals: [...demoProducts].reverse(),
              specialOffers: demoProducts.filter((p) => p.original_price_satang),
              // ของค้างสต๊อกที่ระบบดันขาย (โหมดตัวอย่าง: สมมติ 4 ชิ้นแรก)
              clearance: demoProducts.slice(0, 4).map((p) => ({ ...p, clearance_badge: "พร้อมส่งทันที" })),
          })
        : storefrontApi.home(),
);

export async function getProducts(params: Record<string, unknown>) {
    if (!demoMode) return storefrontApi.products(params);
    const q = String(params.q ?? "").toLowerCase();
    const items = demoProducts.filter(
        (p) =>
            (!q || p.name.toLowerCase().includes(q)) &&
            (!params.category || p.category?.slug === params.category) &&
            (!params.kind || p.kind === params.kind), // ช่องทางขาย (lib/channels.ts)
    );
    return { items, meta: { page: 1, pageSize: 24, total: items.length, totalPages: 1 } };
}

// คำขอเดียวใช้ทั้ง metadata และหน้า
export const getProduct = cache(async (slug: string) => {
    if (demoMode) return demoProduct(slug);
    try {
        return await storefrontApi.product(slug);
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
    }
});

export const getReviews = cache((limit = 12) =>
    demoMode ? Promise.resolve(demoReviews) : storefrontApi.reviews(limit),
);

/** รีวิวของสินค้าชิ้นเดียว (หน้า /products/[slug]) → API GET /reviews?product_id= · โหมดตัวอย่าง = กรองจาก slug */
export const getProductReviews = cache((productId: string, slug: string, limit = 4) =>
    demoMode
        ? Promise.resolve(demoReviews.filter((r) => r.product?.slug === slug).slice(0, limit))
        : storefrontApi.reviews(limit, productId),
);
