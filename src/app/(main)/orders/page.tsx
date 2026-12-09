import type { Metadata } from "next";

import { OrderList } from "@/components/features/account/order-list";
import OrderLookup from "@/components/features/payment/order-lookup";
import { PageTitle } from "@/components/ui/states";
import { accountApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";
import { demoMode } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "ตรวจสอบคำสั่งซื้อ", robots: { index: false } };

export default async function OrdersPage() {
    await requireFeature("order_lookup");
    const actor = await getActor();
    const mine = actor && !demoMode ? await accountApi.orders({ pageSize: 10 }) : null;
    return (
        <div className="container-page max-w-3xl pb-10">
            <PageTitle title="ตรวจสอบคำสั่งซื้อ" subtitle={actor ? "คำสั่งซื้อล่าสุดของคุณ" : "กรอกเลขคำสั่งซื้อและอีเมลที่ใช้สั่งซื้อ"} />
            {mine ? <OrderList orders={mine.items} /> : <OrderLookup />}
        </div>
    );
}
