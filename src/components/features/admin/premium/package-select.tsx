"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { confirm } from "@/components/ui/overlay";

/** เลือกแพ็กเกจแล้วเปิดเลย (?tab=&variant= ใน URL แชร์ได้) · ฟอร์มสต๊อกที่กรอกค้างอยู่จะถามก่อน · ใช้ที่ app/admin/premium/page.tsx */
export default function PackageSelect({
    tab,
    value,
    options,
}: {
    tab: string;
    value: string;
    options: { id: string; label: string }[];
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    async function open(id: string) {
        // stock-intake.tsx ใส่ data-stock-filled เมื่อมีข้อมูลที่ยังไม่บันทึก
        if (
            document.querySelector("[data-stock-filled]") &&
            !(await confirm({
                title: "เปลี่ยนแพ็กเกจ?",
                description: "ข้อมูลในฟอร์มที่ยังไม่บันทึกจะหายไป",
                danger: true,
            }))
        )
            return;
        start(() => router.push(`/admin/premium?${new URLSearchParams({ tab, ...(id && { variant: id }) })}`));
    }
    return (
        <label className="mb-4 flex flex-col gap-1 text-sm">
            แพ็กเกจ
            <select
                value={value}
                disabled={pending}
                aria-busy={pending}
                onChange={(e) => void open(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-card px-3 disabled:opacity-60"
            >
                <option value="">— เลือกแพ็กเกจ —</option>
                {options.map((o) => (
                    <option key={o.id} value={o.id}>
                        {o.label}
                    </option>
                ))}
            </select>
        </label>
    );
}
