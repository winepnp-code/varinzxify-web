"use client";

import { Table2 } from "lucide-react";
import { type ComponentProps, useState } from "react";

import { Button } from "@/components/ui/button";

import StockIntake from "./stock-intake";
import StockTable from "./stock-table";

/**
 * หน้าจัดการสต๊อกของสินค้า: ฟอร์มลงของ (บน) + ตารางสต๊อก (ล่าง)
 *   บันทึกเสร็จ → ตารางโหลดใหม่ เรียงของที่เพิ่งลงขึ้นก่อน และเลื่อนลงไปให้เห็น
 *   ใช้ที่ app/admin/products/[id]/stock/page.tsx
 */
export default function StockWorkspace(props: Omit<ComponentProps<typeof StockIntake>, "onSaved">) {
    const { packages, variantId, rules, canManage } = props;
    const [saved, setSaved] = useState({ count: 0, variantId: "" });
    const pack = packages.find((p) => p.id === variantId);
    const justSaved = saved.variantId === variantId;

    return (
        <>
            {/* ตารางอยู่ใต้ฟอร์ม: ปุ่มนี้พาลงไปดูได้เลย */}
            {pack && (
                <Button asChild variant="soft" className="mb-4 max-sm:w-full">
                    <a href="#stock-table">
                        <Table2 aria-hidden="true" /> ดูตารางสต๊อก · พร้อมขาย {pack.available} ชิ้น
                    </a>
                </Button>
            )}
            <StockIntake
                {...props}
                onSaved={(ids) => {
                    // ลงให้ตัวเลือกอื่นล้วนๆ = ตารางที่เปิดอยู่ไม่มีของใหม่ ไม่ต้องเลื่อน
                    if (ids.includes(variantId)) setSaved((s) => ({ count: s.count + 1, variantId }));
                }}
            />
            {/* ยังไม่ได้เลือกชนิดข้อมูลก็แสดงตาราง (ว่าง) ให้เห็นว่าของจะมาอยู่ตรงนี้ */}
            {pack && (
                <StockTable
                    key={`${variantId}:${justSaved ? saved.count : 0}`}
                    variantId={variantId}
                    name={pack.name}
                    fields={pack.fields ?? []}
                    rules={rules}
                    canManage={canManage}
                    justSaved={justSaved}
                />
            )}
        </>
    );
}
