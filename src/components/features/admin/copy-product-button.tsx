"use client";

import { Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { copyPremiumProduct } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { confirm, toast } from "@/components/ui/overlay";

/** «คัดลอกสินค้า» → สินค้าร่างใหม่ พร้อมตัวเลือก ราคา แม่แบบ กฎ (ไม่คัดลอกสต๊อก/รูป) → API POST /admin/premium/products/:id/copy */
export default function CopyProductButton({ productId, name }: { productId: string; name: string }) {
    const router = useRouter();
    const [pending, start] = useTransition();
    return (
        <Button
            size="sm"
            variant="ghost"
            loading={pending}
            onClick={async () => {
                if (
                    !(await confirm({
                        title: `คัดลอกสินค้า "${name}"?`,
                        description: "ได้สินค้าใหม่สถานะร่าง พร้อมตัวเลือก ราคา แม่แบบ และกฎ (ไม่คัดลอกสต๊อกและรูป)",
                    }))
                )
                    return;
                start(async () => {
                    const res = await copyPremiumProduct(productId);
                    toast.result(res, "คัดลอกสินค้าแล้ว");
                    if (res.ok) router.push(`/admin/products/${res.data.id}`);
                });
            }}
        >
            {pending ? null : <Copy aria-hidden="true" />}
            คัดลอกสินค้า
        </Button>
    );
}
