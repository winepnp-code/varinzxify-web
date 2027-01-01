import type { lineStickerApi } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";

type Product = Awaited<ReturnType<typeof lineStickerApi.catalog>>["products"][number];

export const priceLabels: Record<Exclude<Product["price_status"], "priced">, string> = {
    verify_on_select: "เปิดชุดเพื่อดูราคา",
    awaiting_markup: "ร้านยังไม่ได้ตั้งราคา",
    awaiting_cost: "รออัปเดตต้นทุน",
    price_review: "ราคากำลังตรวจสอบ",
    not_for_sale: "ชุดนี้ยังไม่เปิดขาย",
    provider_unavailable: "ร้านยังไม่พร้อมตรวจราคา",
};

export function LineGiftPrice({ price_status, price_satang }: Pick<Product, "price_status" | "price_satang">) {
    if (price_status === "priced" && price_satang !== null) {
        return <span className="font-semibold tabular-nums text-primary">{formatTHB(price_satang)}</span>;
    }
    return <span className="text-sm text-muted-foreground">{priceLabels[price_status === "priced" ? "verify_on_select" : price_status]}</span>;
}
