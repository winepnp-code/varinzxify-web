import type { Metadata } from "next";

import TicketForm from "@/components/features/account/ticket-form";
import CustomerSecretary from "@/components/features/secretary/customer-helper";
import { PageTitle } from "@/components/ui/states";
import { accountApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { demoMode } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";
import { warrantyUntil } from "@/lib/warranty";

export const metadata: Metadata = { title: "แจ้งเคลมสินค้า", robots: { index: false } };

export default async function SupportPage() {
    await requireFeature("support");
    await requireActor("/support");
    const orders = demoMode ? { items: [] } : await accountApi.orders({ pageSize: 20 });
    // รายการที่เคลมได้ = ส่งมอบแล้ว + ยังอยู่ในประกัน (lib/warranty.ts สูตรเดียวกับ API) → ไม่ให้ลูกค้าเลือกของที่ API จะปฏิเสธ
    const now = Date.now();
    const items = orders.items
        .filter((o) => o.status === "delivered" || o.status === "processing")
        .flatMap((o) =>
            o.items.flatMap((i) => {
                const until = warrantyUntil(i.delivered_at, i.variant.warranty_days);
                if (!until || until.getTime() < now) return [];
                return [
                    {
                        id: i.id,
                        order_id: o.id,
                        label: `${o.order_no} · ${i.variant.product.name} ${i.variant.name} · เคลมได้ถึง ${until.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "Asia/Bangkok" })}`,
                    },
                ];
            }),
        );

    return (
        <div className="container-page max-w-2xl pb-10">
            <PageTitle title="แจ้งปัญหา / แจ้งเคลม" subtitle="ทีมงานตอบกลับตามลำดับ ติดตามสถานะได้ที่บัญชีของฉัน" />
            <CustomerSecretary page="/support" />
            <div id="support-form" className="scroll-mt-24">
                <TicketForm items={items} />
            </div>
        </div>
    );
}
