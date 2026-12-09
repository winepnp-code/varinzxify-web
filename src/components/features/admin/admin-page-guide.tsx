"use client";

import { usePathname } from "next/navigation";

import { PreviewPlacement } from "./admin-preview";
import { adminDestination } from "./preview-destinations";

/** ข้อความปลายทางร่วมกับพรีวิวบนปุ่มและฟอร์มของหน้าเดียวกัน */
export default function AdminPageGuide() {
    const path = usePathname();
    if (!path || path.startsWith("/admin/settings") || path.startsWith("/admin/r/") || path === "/admin/products/new")
        return null;
    const destination = adminDestination(path);
    if (!destination) return null;
    return (
        <details className="mb-4 rounded-xl border border-border bg-muted/40 p-3">
            <summary className="cursor-pointer text-sm font-medium">ข้อมูลในหน้านี้จะไปแสดงหรือมีผลที่ไหน</summary>
            <div className="mt-3">
                <PreviewPlacement destinations={[destination]} />
            </div>
        </details>
    );
}
