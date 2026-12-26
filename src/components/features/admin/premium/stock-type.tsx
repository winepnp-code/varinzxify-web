"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { choosePremiumTemplate } from "@/app/actions/premium";
import { toast } from "@/components/ui/overlay";
import type { StockPackage, StockTemplate } from "@/lib/stock-packages";

/**
 * แพ็กเกจที่ยังไม่มีแม่แบบฟอร์ม: เลือกชนิดข้อมูลครั้งแรกตรงนี้ (เช่น อีเมล+รหัสผ่าน หรือ ลิงก์)
 *   → API PUT /admin/premium/variants/:id/setup
 * มีสต๊อกแบบเดิมค้าง หรือไม่ได้ส่งจากสต๊อก = ไม่เปลี่ยนให้เอง พาไปตั้งค่าที่หน้าสินค้า
 */
export default function StockType({
    pack,
    templates,
    productId,
    canManage,
}: {
    pack: StockPackage;
    templates: StockTemplate[];
    productId: string;
    canManage: boolean;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const legacy = pack.available > 0;

    if (pack.delivery_mode !== "inventory" || legacy || !canManage)
        return (
            <p className="rounded-xl bg-pastel-peach p-4 text-sm">
                {!canManage
                    ? "ตัวเลือกนี้ยังไม่ได้เลือกชนิดข้อมูล ให้ผู้ที่จัดการสินค้าได้เป็นคนตั้ง"
                    : legacy
                      ? `ตัวเลือกนี้ยังมีสต๊อกแบบเดิมเหลือ ${pack.available} ชิ้น ขายให้หมดหรือตรวจสอบก่อนเปลี่ยนเป็นสต๊อกรายจอ`
                      : "ตัวเลือกนี้ไม่ได้ตั้งให้ส่งจากสต๊อก เปลี่ยนวิธีส่งก่อนจึงลงข้อมูลได้"}
                {canManage && (
                    <>
                        {" "}
                        <Link
                            href={legacy ? "/admin/inventory" : `/admin/products/${productId}`}
                            className="text-primary underline"
                        >
                            {legacy ? "ไปหน้าสต๊อกแบบเดิม" : "ไปตั้งค่าที่หน้าสินค้า"}
                        </Link>
                    </>
                )}
            </p>
        );

    return (
        <fieldset className="flex flex-col gap-2 rounded-xl bg-muted/40 p-4 text-sm">
            <legend className="sr-only">เลือกชนิดข้อมูล</legend>
            <b className="font-medium">ตัวเลือกนี้ส่งข้อมูลแบบไหนให้ลูกค้า (เลือกครั้งเดียว)</b>
            <div className="grid gap-2 sm:grid-cols-2">
                {templates.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        disabled={pending}
                        className="rounded-lg border border-border bg-card p-3 text-left hover:bg-muted disabled:opacity-50"
                        onClick={() =>
                            start(async () => {
                                const res = await choosePremiumTemplate(pack.id, t.id);
                                toast.result(res, "ตั้งชนิดข้อมูลแล้ว");
                                if (res.ok) router.refresh();
                            })
                        }
                    >
                        <span className="block font-medium">{t.name}</span>
                        <span className="block text-xs text-muted-foreground">
                            {t.fields
                                .filter((f) => f.audience === "stock")
                                .map((f) => f.label)
                                .join(" · ")}
                        </span>
                    </button>
                ))}
            </div>
        </fieldset>
    );
}
