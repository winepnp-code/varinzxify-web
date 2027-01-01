import { getActor } from "@/lib/auth";
import { premiumApi } from "@/lib/api/endpoints";
import { paysWholesale } from "@/lib/validators/access";

/**
 * ราคาตัวแทนต่ำสุดของแต่ละสินค้า { product_id: สตางค์ } สำหรับการ์ดสินค้า (ProductGrid ← product-card.tsx)
 * ไม่ใช่ตัวแทนหรือเจ้าของร้าน/ยังไม่ล็อกอิน → {} ไม่เรียก API · เรียกไม่สำเร็จ → {} (การ์ดแสดงราคาปลีกแทน)
 * ← API GET /premium/reseller-prices
 */
export async function getAgentPrices(productIds: string[]): Promise<Record<string, number>> {
    if (!productIds.length) return {};
    const actor = await getActor().catch(() => null);
    if (!paysWholesale(actor)) return {};
    return premiumApi.resellerPrices(productIds).catch(() => ({}));
}

/**
 * หน้าสินค้า/หน้าฟอนต์: เปลี่ยนราคาแพ็กเกจเป็นราคาตัวแทนของคนที่ล็อกอิน (ราคาปลีกแสดงขีดฆ่า)
 * ตรงกับราคาในตะกร้าและยอดที่ตัดจริง ← API GET /products/:id/agent-prices · เรียกไม่สำเร็จ = แสดงราคาปลีก
 */
export async function withAgentPrices<T extends { sale_price_satang: number; original_price_satang: number | null }>(
    productId: string,
    items: T[],
    variantId: (item: T) => string,
): Promise<T[]> {
    const actor = await getActor().catch(() => null);
    if (!paysWholesale(actor) || !items.length) return items;
    const prices = await premiumApi.agentPrices(productId).catch((): Record<string, number> => ({}));
    return items.map((item) => {
        const price = prices[variantId(item)];
        return price === undefined || price >= item.sale_price_satang
            ? item
            : { ...item, sale_price_satang: price, original_price_satang: item.sale_price_satang };
    });
}
