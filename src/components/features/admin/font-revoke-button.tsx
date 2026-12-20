"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { fontRevoke } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { confirm, toast } from "@/components/ui/overlay";

/**
 * เพิกถอนใบอนุญาตฟอนต์ (ต้องใส่เหตุผล) → API POST /admin/fonts/licenses/:id/revoke
 * หลังเพิกถอน: ลูกค้าโหลดไฟล์ไม่ได้ และหน้าตรวจสอบสาธารณะขึ้น "ถูกเพิกถอน" ← app/admin/fonts/licenses/page.tsx
 */
export function FontRevokeButton({ id, licenseNo }: { id: string; licenseNo: string }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    async function revoke() {
        let reason = "";
        const ok = await confirm({
            title: `เพิกถอนใบ ${licenseNo}?`,
            description: "ลูกค้าจะโหลดไฟล์ไม่ได้ และหน้าตรวจสอบจะแสดงว่าถูกเพิกถอน (ย้อนกลับไม่ได้)",
            danger: true,
            confirmText: "เพิกถอน",
            body: (
                <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium">เหตุผล (ลูกค้าเห็น)</span>
                    <input
                        autoFocus
                        maxLength={300}
                        onChange={(e) => (reason = e.target.value)}
                        placeholder="เช่น คืนเงินแล้ว / พบการแจกไฟล์"
                        className="h-10 rounded-lg border border-input bg-card px-3"
                    />
                </label>
            ),
        });
        if (!ok) return;
        if (reason.trim().length < 3) return void toast.error("กรอกเหตุผลอย่างน้อย 3 ตัวอักษร");
        start(async () => {
            const res = await fontRevoke(id, reason.trim());
            if (toast.result(res, "เพิกถอนแล้ว")) router.refresh();
        });
    }
    return (
        <Button size="sm" variant="outline" onClick={revoke} loading={pending}>
            เพิกถอน
        </Button>
    );
}
