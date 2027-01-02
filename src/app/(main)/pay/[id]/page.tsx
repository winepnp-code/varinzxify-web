import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ScanPayStatus } from "@/components/features/scan-pay/scan-pay-status";
import { PageTitle } from "@/components/ui/states";
import { requireActor } from "@/lib/auth";

export const metadata: Metadata = { title: "สแกนจ่ายพร้อมเพย์", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** QR ของการซื้อ 1 ครั้ง (ทุกหน้าที่เลือก "สแกนพร้อมเพย์" พามาที่นี่) → API GET /scan-pay/:id เจ้าของเท่านั้น */
export default async function ScanPayPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!UUID.test(id)) notFound();
    await requireActor(`/pay/${id}`);
    return (
        <div className="container-page max-w-md pb-10">
            <PageTitle title="สแกนจ่ายพร้อมเพย์" />
            <ScanPayStatus id={id} />
        </div>
    );
}
