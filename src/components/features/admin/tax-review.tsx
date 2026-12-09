"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { resendTaxInvoice, reviewTaxRequest } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import { ActionButton } from "./controls";
import { PreviewRows } from "./admin-preview";

const TAX_PREVIEWS = {
    approve: { label: "อนุมัติและออกเอกสาร", result: "ระบบออกเลขที่ใบกำกับภาษีจริงและส่งอีเมลให้ลูกค้า" },
    changes: { label: "ขอแก้ไขข้อมูล", result: "ลูกค้าเห็นเหตุผลและกลับมาแก้ไขข้อมูลในหน้าคำขอใบกำกับภาษีได้" },
    reject: { label: "ปฏิเสธ", result: "คำขอจะขึ้นสถานะปฏิเสธพร้อมเหตุผลในหน้าคำขอใบกำกับภาษีของลูกค้า" },
};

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
            const preview = TAX_PREVIEWS[decision];
            if (
                !(await confirm({
                    title: `พรีวิวก่อน${preview.label}`,
                    description: preview.result,
                    confirmText: preview.label,
                    cancelText: "กลับไปแก้ไข",
                    body: (
                        <PreviewRows
                            rows={[
                                ...(decision === "approve"
                                    ? [
                                          { label: "ชื่อรายการในใบกำกับ", value: items.find((i) => i.code === item)?.th },
                                          { label: "ยอดในใบกำกับ", value: amountText },
                                      ]
                                    : []),
                                { label: "หมายเหตุถึงลูกค้า", value: note.trim() || "—" },
                            ]}
                        />
                    ),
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
    return <ActionButton action={() => resendTaxInvoice(id)} label="ส่งอีเมลอีกครั้ง" done="ส่งอีเมลแล้ว" />;
}
