import { getActor } from "@/lib/auth";
import { premiumApi } from "@/lib/api/endpoints";

/**
 * ราคาตัวแทนต่ำสุดของแต่ละสินค้า { product_id: สตางค์ } สำหรับการ์ดสินค้า (ProductGrid ← product-card.tsx)
 * ไม่ใช่ตัวแทน/ยังไม่ล็อกอิน → {} ไม่เรียก API · เรียกไม่สำเร็จ → {} (การ์ดแสดงราคาปลีกแทน)
 * ← API GET /premium/reseller-prices
 */
export async function getAgentPrices(productIds: string[]): Promise<Record<string, number>> {
    if (!productIds.length) return {};
    const actor = await getActor().catch(() => null);
    if (!actor?.roles.includes("reseller")) return {};
    return premiumApi.resellerPrices(productIds).catch(() => ({}));
}
