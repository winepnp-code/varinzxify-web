import type { Metadata } from "next";

import CheckoutSteps from "@/components/features/checkout/checkout-steps";
import PaymentStatus from "@/components/features/payment/payment-status";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "แจ้งชำระเงิน", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PaymentPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
    const { order } = await searchParams;
    const settings = await getSettings();
    return (
        <div className="container-page max-w-xl pb-10">
            <PageTitle title="ชำระเงิน" />
            <CheckoutSteps current={2} />
            {order && UUID.test(order) ? (
                <PaymentStatus orderId={order} bank={settings.payment_info} storeName={settings.store.name} />
            ) : (
                <EmptyState
                    title="ไม่พบคำสั่งซื้อ"
                    hint="เปิดลิงก์จากหน้าสั่งซื้อหรืออีเมลอีกครั้ง หรือค้นหาคำสั่งซื้อของคุณ"
                    action={{ href: "/orders", label: "ตรวจสอบคำสั่งซื้อ" }}
                />
            )}
        </div>
    );
}
