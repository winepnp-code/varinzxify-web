"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { archiveProduct } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { confirm, toast } from "@/components/ui/overlay";

/** ลบออกจากสต๊อกด้วย DELETE /admin/products/:id ซึ่งเก็บถาวรและรักษาสิทธิ์ลูกค้าเดิม */
export function FontDeleteButton({ id, name, returnToList = false }: { id: string; name: string; returnToList?: boolean }) {
    const router = useRouter();
    const [pending, start] = useTransition();

    async function remove() {
        const accepted = await confirm({
            title: `ลบฟอนต์ “${name}” ออกจากร้าน?`,
            description: "ฟอนต์จะถูกเก็บถาวรและหายจากหน้าร้านกับรายการฟอนต์ทั้งหมด ไฟล์ คำสั่งซื้อ และใบอนุญาตเดิมจะยังอยู่",
            confirmText: "ยืนยันการลบ",
            danger: true,
        });
        if (!accepted) return;
        start(async () => {
            const res = await archiveProduct(id);
            if (!toast.result(res, `ลบ “${name}” ออกจากร้านแล้ว`)) return;
            if (returnToList) router.replace("/admin/fonts");
        });
    }

    return (
        <Button
            type="button"
            size="sm"
            variant="outline"
            className="border-destructive/30 text-destructive hover:bg-destructive/10"
            aria-label={`ลบฟอนต์ ${name}`}
            onClick={remove}
            loading={pending}
        >
            {!pending && <Trash2 aria-hidden="true" />}
            ลบ
        </Button>
    );
}
