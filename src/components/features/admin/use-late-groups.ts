"use client";

import { useEffect, useState } from "react";

import type { ResolvedGroup } from "./admin-menu";

/** เมนูที่มีตัวเลขงานค้าง ซึ่งเซิร์ฟเวอร์ส่งตามมาหลังหน้าขึ้นแล้ว (app/admin/layout.tsx) */
export type CountedGroups = Promise<ResolvedGroup[]>;

/**
 * ใช้เมนูที่ได้ทันทีก่อน แล้วสลับเป็นชุดที่มีตัวเลขเมื่อมาถึง
 * ไม่ใช้ Suspense เพราะจะสร้างเมนูใหม่ทั้งชุด กลุ่มที่เพิ่งกดกาง/พับจะหาย
 */
export function useLateGroups(groups: ResolvedGroup[], counted: CountedGroups) {
    const [late, setLate] = useState<ResolvedGroup[] | null>(null);
    useEffect(() => {
        let live = true;
        void counted.then((value) => live && setLate(value));
        return () => {
            live = false;
        };
    }, [counted]);
    return late ?? groups;
}
