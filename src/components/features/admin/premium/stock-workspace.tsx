"use client";

import { type ComponentProps, useState } from "react";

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
            <StockIntake
                {...props}
                onSaved={(ids) => {
                    // ลงให้ตัวเลือกอื่นล้วนๆ = ตารางที่เปิดอยู่ไม่มีของใหม่ ไม่ต้องเลื่อน
                    if (ids.includes(variantId)) setSaved((s) => ({ count: s.count + 1, variantId }));
                }}
            />
            {pack?.fields && (
                <StockTable
                    key={`${variantId}:${justSaved ? saved.count : 0}`}
                    variantId={variantId}
                    name={pack.name}
                    fields={pack.fields}
                    rules={rules}
                    canManage={canManage}
                    justSaved={justSaved}
                />
            )}
        </>
    );
}
