"use client";

import { Copy, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { archiveProduct } from "@/app/actions/admin";
import { copyPremiumProduct } from "@/app/actions/premium";
import { Button } from "@/components/ui/button";
import { confirm, toast } from "@/components/ui/overlay";

const ICON = "size-9 rounded-xl";

/**
 * ปุ่มท้ายแถวของรายการสินค้า (product-list.tsx): แก้ไข · คัดลอก · ลบ
 *   ลบ = เก็บถาวร (API DELETE /admin/products/:id) ออเดอร์เดิมของลูกค้ายังอยู่
 *   คัดลอก → API POST /admin/premium/products/:id/copy แล้วเปิดสินค้าใหม่ให้แก้ต่อ
 */
export default function ProductRowActions({
    id,
    name,
    archived,
    canCopy,
}: {
    id: string;
    name: string;
    archived: boolean;
    canCopy: boolean;
}) {
    const router = useRouter();
    const [copying, startCopy] = useTransition();
    const [removing, startRemove] = useTransition();

    async function copy() {
        const ok = await confirm({
            title: `คัดลอกสินค้า "${name}"?`,
            description: "ได้สินค้าใหม่สถานะร่าง พร้อมตัวเลือก ราคา แม่แบบ และกฎ (ไม่คัดลอกสต๊อกและรูป)",
        });
        if (!ok) return;
        startCopy(async () => {
            const res = await copyPremiumProduct(id);
            toast.result(res, "คัดลอกสินค้าแล้ว");
            if (res.ok) router.push(`/admin/products/${res.data.id}`);
        });
    }

    async function remove() {
        const ok = await confirm({
            title: `ลบสินค้า "${name}" ออกจากร้าน?`,
            description: "สินค้าจะถูกเก็บถาวรและหายจากหน้าร้าน คำสั่งซื้อเดิมของลูกค้ายังอยู่",
            confirmText: "ยืนยันการลบ",
            danger: true,
        });
        if (!ok) return;
        startRemove(async () => {
            if (toast.result(await archiveProduct(id), `ลบ "${name}" ออกจากร้านแล้ว`)) router.refresh();
        });
    }

    return (
        <span className="flex justify-end gap-1.5">
            <Button asChild size="icon" variant="outline" className={ICON}>
                <Link href={`/admin/products/${id}`} aria-label={`แก้ไข ${name}`}>
                    <Pencil aria-hidden="true" />
                </Link>
            </Button>
            {canCopy && (
                <Button size="icon" variant="outline" className={ICON} aria-label={`คัดลอก ${name}`} loading={copying} onClick={copy}>
                    {!copying && <Copy aria-hidden="true" />}
                </Button>
            )}
            {!archived && (
                <Button
                    size="icon"
                    variant="outline"
                    className={`${ICON} border-destructive/30 text-destructive hover:bg-destructive/10`}
                    aria-label={`ลบ ${name}`}
                    loading={removing}
                    onClick={remove}
                >
                    {!removing && <Trash2 aria-hidden="true" />}
                </Button>
            )}
        </span>
    );
}
