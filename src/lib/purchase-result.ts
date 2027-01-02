import { orderGameTopup as gameTopup } from "@/app/actions/account";
import { premiumBuy as buy, premiumBuyDirect as buyDirect, premiumRenew as renew } from "@/app/actions/premium";
import type { ActionResult } from "@/app/actions/result";
import { orderRobux as robux } from "@/app/actions/robux";
import { checkout as cartCheckout } from "@/app/actions/shop";

/**
 * คำสั่งที่ตัดเงินลูกค้า: กันหักเงินซ้ำเมื่อผลซื้อไม่แน่ (เน็ตหลุด หมดเวลา ระบบขัดข้อง) ← lib/api/client.ts · app/actions/result.ts
 *   ไม่แน่ = เก็บ idempotency key เดิมไว้ กดซื้ออีกครั้งได้ออเดอร์เดิม ไม่หักเงินซ้ำ
 *   แน่ว่าไม่สำเร็จ (ของหมด เงินไม่พอ) = ใช้ key ใหม่ได้
 * ใช้ใน: premium-buy, premium-delivery (ต่ออายุ), checkout-form, game-topup-form, bill-pay-form, robux-form
 */
const UNSURE = new Set(["api_unreachable", "http_error", "internal_error", "rate_limited"]);
export const purchaseUnsure = (code: string) => UNSURE.has(code);

/** เน็ตลูกค้าหลุดกลางทาง = บอกให้กดซ้ำได้ แทนที่หน้าเว็บจะล้มและลืม key */
function safe<A extends unknown[], T>(action: (...args: A) => Promise<ActionResult<T>>) {
    return (...args: A): Promise<ActionResult<T>> =>
        action(...args).catch(() => ({
            ok: false as const,
            code: "api_unreachable",
            message: "ยืนยันผลการซื้อไม่ได้ เช็กอินเทอร์เน็ตแล้วกดอีกครั้งได้เลย ไม่หักเงินซ้ำ",
        }));
}

export const orderGameTopup = safe(gameTopup);
export const premiumBuy = safe(buy);
export const premiumBuyDirect = safe(buyDirect);
export const premiumRenew = safe(renew);
export const orderRobux = safe(robux);
export const checkout = safe(cartCheckout);
