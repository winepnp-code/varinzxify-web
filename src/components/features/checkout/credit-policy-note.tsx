import { cn } from "@/lib/utils";

/**
 * เงื่อนไขที่ลูกค้าต้องเห็นก่อนกดจ่าย: จ่ายก่อนส่ง · ร้านไม่พร้อมส่ง = คืนเครดิต ไม่โอนคืน
 *   ใช้ใน checkout-form.tsx (ตะกร้า) และ products/premium-buy.tsx (ซื้อทันที) · ต้องล็อกอินก่อนซื้อ จึงมีกระเป๋าให้คืนเสมอ
 *   การคืนเครดิตจริงอยู่ที่ API POST /admin/orders/:id/cancel-refund
 */
export function CreditPolicyNote({ className }: { className?: string }) {
    return (
        <p className={cn("rounded-xl bg-pastel-peach/60 p-3 text-sm text-foreground", className)}>
            ต้องชำระเงินก่อนส่งสินค้าทุกรายการ · หากร้านไม่พร้อมส่ง ระบบจะ<b>คืนเครดิตเข้ากระเป๋าในเว็บ</b>
            ให้อัตโนมัติ และ<b>ไม่สามารถโอนคืนเข้าบัญชีธนาคารได้</b>
        </p>
    );
}
