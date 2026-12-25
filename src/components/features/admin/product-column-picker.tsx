"use client";

import { Columns3 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Popover } from "@/components/ui/overlay";

import { COLUMNS_COOKIE, DEFAULT_COLUMNS, PRODUCT_COLUMNS, type ProductColumn, writeColumns } from "./product-columns";

/** บันทึกคอลัมน์ที่เลือกลง cookie → product-list.tsx อ่านตอนวาดตาราง */
function remember(keys: ProductColumn[]) {
    document.cookie = `${COLUMNS_COOKIE}=${writeColumns(keys)}; path=/admin; max-age=31536000; samesite=lax`;
}

/** ปุ่ม «แสดงคอลัมน์» ของตารางสินค้า: ติ๊กแล้วตารางเปลี่ยนทันที และจำไว้ใช้ทั้ง 3 หน้าสินค้า */
export default function ProductColumnPicker({ visible }: { visible: ProductColumn[] }) {
    const router = useRouter();
    const [shown, setShown] = useState(visible);
    const [, start] = useTransition();

    function apply(next: ProductColumn[]) {
        setShown(next);
        remember(next);
        start(() => router.refresh());
    }

    return (
        <Popover
            align="end"
            label="เลือกคอลัมน์ที่จะแสดง"
            trigger={
                <Button variant="outline" size="sm" data-guide="products.columns">
                    <Columns3 aria-hidden="true" /> แสดงคอลัมน์
                </Button>
            }
        >
            <fieldset className="flex flex-col text-sm">
                <legend className="mb-1 font-medium">คอลัมน์ที่จะแสดง</legend>
                {PRODUCT_COLUMNS.map((c) => (
                    <label key={c.key} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 hover:bg-muted">
                        <input
                            type="checkbox"
                            checked={shown.includes(c.key)}
                            onChange={(e) =>
                                apply(e.target.checked ? [...shown, c.key] : shown.filter((k) => k !== c.key))
                            }
                        />
                        {c.label}
                    </label>
                ))}
            </fieldset>
            <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => apply(DEFAULT_COLUMNS)}>
                กลับเป็นค่าเริ่มต้น
            </Button>
        </Popover>
    );
}
