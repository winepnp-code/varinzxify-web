"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { gameTopupJobAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirm, toast } from "@/components/ui/overlay";
import { PreviewRows } from "./admin-preview";

const JOB_PREVIEWS = {
    retry: { label: "ลองใหม่", result: "จะส่งงานรายการนี้เข้าคิวเติมเกมอีกครั้ง" },
    succeed: { label: "ยืนยันสำเร็จ", result: "ลูกค้าจะเห็นผลว่าเติมเกมสำเร็จในรายละเอียดคำสั่งซื้อ" },
    refund: { label: "คืนเงิน", result: "ระบบคืนยอดของรายการนี้เข้ากระเป๋าลูกค้า ตรวจสอบผลการเติมที่ wePAY ก่อนยืนยัน" },
};

/**
 * ปุ่มจัดการงานเติมเกมที่ "ต้องตรวจสอบ" (หน้า /admin/game-delivery)
 *   ลองใหม่: ส่ง wePAY ซ้ำด้วย dest_ref เดิม (ถ้า wePAY เคยรับแล้วจะตอบซ้ำ ไม่ตัดเงินซ้ำ)
 *   ยืนยันสำเร็จ: ตรวจในเกม/ใน wePAY แล้วว่าเข้าจริง → ส่งมอบ
 *   คืนเงิน: คืนยอดของรายการนี้เข้ากระเป๋าลูกค้า (ทำได้ครั้งเดียว)
 * รายการของเซลล์ Garena (seller): ไม่มีปุ่มลองใหม่ (ไม่ส่ง wePAY) · ใส่ทุนจริงได้ตอนยืนยัน → รายงานกำไรถูกต้อง
 * ส่ง → gameTopupJobAction (app/actions/admin.ts) → API POST /admin/game-topup/jobs/:item
 */
export default function GameJobActions({ item, seller = false }: { item: string; seller?: boolean }) {
    const router = useRouter();
    const [note, setNote] = useState("");
    const [cost, setCost] = useState("");
    const [pending, start] = useTransition();

    function act(action: "retry" | "succeed" | "refund") {
        start(async () => {
            if (action !== "retry" && note.trim().length < 3) {
                toast.error(`กรุณาใส่หมายเหตุ เช่น ${seller ? "เซลล์เติมให้แล้ว" : "ตรวจใน wePAY แล้ว"}`);
                return;
            }
            // ช่องทุนใช้เฉพาะตอนยืนยันสำเร็จของรายการเซลล์ · เว้นว่าง = ใช้ทุนเดิมของแพ็กเกจ
            const costBaht = seller && action === "succeed" && cost.trim() ? Number(cost) : undefined;
            if (costBaht !== undefined && !(costBaht >= 0)) {
                toast.error("ทุนต้องเป็นตัวเลข");
                return;
            }
            const preview = JOB_PREVIEWS[action];
            if (
                !(await confirm({
                    title: `พรีวิวก่อน${preview.label}`,
                    description:
                        seller && action === "refund"
                            ? "ระบบคืนยอดของรายการนี้เข้ากระเป๋าลูกค้า ตรวจกับเซลล์ว่ายังไม่ได้เติมก่อนยืนยัน"
                            : preview.result,
                    confirmText: preview.label,
                    cancelText: "กลับไปแก้ไข",
                    danger: action === "refund",
                    body: (
                        <PreviewRows
                            rows={[
                                { label: "หมายเหตุ", value: note.trim() || "—" },
                                ...(costBaht !== undefined ? [{ label: "ทุนที่จ่ายเซลล์", value: `฿${costBaht}` }] : []),
                            ]}
                        />
                    ),
                }))
            )
                return;
            const r = await gameTopupJobAction(item, action, note.trim() || undefined, costBaht);
            toast.result(
                r,
                action === "retry" ? "ส่งเข้าคิวใหม่แล้ว" : action === "succeed" ? "บันทึกว่าเติมสำเร็จแล้ว" : "คืนเงินแล้ว",
            );
            if (r.ok) router.refresh();
        });
    }

    return (
        <div className="flex flex-wrap items-center gap-2 pt-1">
            <Input
                aria-label="หมายเหตุ"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="หมายเหตุ (จำเป็นเมื่อยืนยัน/คืนเงิน)"
                className="h-9 max-w-xs"
                maxLength={300}
            />
            {seller ? (
                <Input
                    aria-label="ทุนที่จ่ายเซลล์ (บาท)"
                    type="number"
                    min={0}
                    step="0.01"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    placeholder="ทุนที่จ่ายเซลล์ (บาท)"
                    className="h-9 w-48"
                />
            ) : (
                <Button size="sm" variant="soft" loading={pending} onClick={() => act("retry")}>
                    ลองใหม่
                </Button>
            )}
            <Button size="sm" variant="soft" disabled={pending} onClick={() => act("succeed")}>
                ยืนยันสำเร็จ
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => act("refund")}>
                คืนเงิน
            </Button>
        </div>
    );
}
