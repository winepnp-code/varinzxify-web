"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { resendTaxInvoice, reviewTaxRequest } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";

/**
 * ตรวจคำขอใบกำกับภาษี (หลังบ้าน /admin/tax-requests)
 *   อนุมัติ: เลือกชื่อรายการ (ระบบแนะนำจากสิ่งที่ลูกค้าใช้ยอดเติมซื้อ) → ออกเลขที่ + ส่งอีเมล
 *   ขอแก้ไข / ปฏิเสธ: ต้องใส่เหตุผล (ลูกค้าเห็นในหน้าคำขอ)
 * ส่ง → reviewTaxRequest (app/actions/admin.ts) → API POST /admin/tax/requests/:id/review
 */
export default function TaxReview({
    id,
    amountText,
    suggested,
    items,
}: {
    id: string;
    amountText: string;
    suggested: string;
    items: readonly { code: string; th: string; label: string }[];
}) {
    const router = useRouter();
    const [item, setItem] = useState(suggested);
    const [note, setNote] = useState("");
    const [pending, start] = useTransition();

    function submit(decision: "approve" | "changes" | "reject") {
        start(async () => {
            if (decision !== "approve" && !note.trim()) {
                toast.error("กรุณาใส่เหตุผลให้ลูกค้า");
                return;
            }
            if (
                decision === "approve" &&
                !(await confirm({
                    title: `ออกใบกำกับภาษี ${amountText}?`,
                    description: "ออกเลขที่เอกสารจริงทันทีและส่งอีเมลให้ลูกค้า (ยกเลิกภายหลังต้องออกใบลดหนี้)",
                }))
            )
                return;
            const r = await reviewTaxRequest(id, { decision, item, note: note.trim() || undefined });
            toast.result(
                r,
                decision === "approve"
                    ? r.ok && r.data.status === "emailed"
                        ? "ออกเอกสารและส่งอีเมลแล้ว"
                        : "ออกเอกสารแล้ว (ยังไม่ได้ส่งอีเมล — ตรวจการตั้งค่าอีเมล)"
                    : decision === "changes"
                      ? "ส่งคำขอแก้ไขให้ลูกค้าแล้ว"
                      : "ปฏิเสธคำขอแล้ว",
            );
            if (r.ok) router.refresh();
        });
    }

    return (
        <div className="space-y-3 border-t border-border pt-3">
            <label className="block space-y-1 text-sm">
                <span className="font-medium">ชื่อรายการในใบกำกับ</span>
                <select
                    value={item}
                    onChange={(e) => setItem(e.target.value)}
                    className="h-11 w-full rounded-md border border-input bg-card px-3"
                >
                    {items.map((i) => (
                        <option key={i.code} value={i.code}>
                            {i.label} · {i.th}
                            {i.code === suggested ? " (ระบบแนะนำ)" : ""}
                        </option>
                    ))}
                </select>
            </label>
            <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="หมายเหตุถึงลูกค้า (จำเป็นเมื่อขอแก้ไข/ปฏิเสธ)"
                aria-label="หมายเหตุถึงลูกค้า"
            />
            <div className="flex flex-wrap gap-2">
                <Button size="sm" loading={pending} onClick={() => submit("approve")}>
                    อนุมัติและออกเอกสาร
                </Button>
                <Button size="sm" variant="soft" disabled={pending} onClick={() => submit("changes")}>
                    ขอแก้ไขข้อมูล
                </Button>
                <Button size="sm" variant="ghost" disabled={pending} onClick={() => submit("reject")}>
                    ปฏิเสธ
                </Button>
            </div>
        </div>
    );
}

/** ส่งอีเมลเอกสารซ้ำ (คำขอที่อนุมัติแล้วแต่ยังไม่ได้ส่งอีเมล) */
export function ResendTaxInvoice({ id }: { id: string }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    return (
        <Button
            size="sm"
            variant="outline"
            loading={pending}
            onClick={() =>
                start(async () => {
                    const r = await resendTaxInvoice(id);
                    toast.result(r, "ส่งอีเมลแล้ว");
                    if (r.ok) router.refresh();
                })
            }
        >
            ส่งอีเมลอีกครั้ง
        </Button>
    );
}
