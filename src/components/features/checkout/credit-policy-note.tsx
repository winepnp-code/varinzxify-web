import { cn } from "@/lib/utils";

/**
 * เงื่อนไขที่ลูกค้าต้องเห็นก่อนกดจ่าย: จ่ายก่อนส่ง · ร้านไม่พร้อมส่ง = คืนเครดิต ไม่โอนคืน
 *   ใช้ใน checkout-form.tsx (ตะกร้า) และ products/premium-buy.tsx (ซื้อทันที)
 *   การคืนเครดิตจริงอยู่ที่ API POST /admin/orders/:id/cancel-refund
 *   guest = ไม่ได้เข้าสู่ระบบ → ไม่มีกระเป๋าให้คืนเครดิต
 */
export function CreditPolicyNote({ guest = false, className }: { guest?: boolean; className?: string }) {
    return (
        <p className={cn("rounded-xl bg-pastel-peach/60 p-3 text-sm text-foreground", className)}>
            {guest ? (
                <>
                    ต้องชำระเงินก่อนส่งสินค้าทุกรายการ · แนะนำให้<b>เข้าสู่ระบบก่อนซื้อ</b>{" "}
                    เพื่อรับเครดิตคืนอัตโนมัติหากร้านไม่พร้อมส่ง
                    · ถ้าซื้อโดยไม่เข้าสู่ระบบ ร้านจะติดต่อคืนเงินทางช่องทางที่ชำระมา
                </>
            ) : (
                <>
                    ต้องชำระเงินก่อนส่งสินค้าทุกรายการ · หากร้านไม่พร้อมส่ง ระบบจะ<b>คืนเครดิตเข้ากระเป๋าในเว็บ</b>
                    ให้อัตโนมัติ และ<b>ไม่สามารถโอนคืนเข้าบัญชีธนาคารได้</b>
                </>
            )}
        </p>
    );
}
