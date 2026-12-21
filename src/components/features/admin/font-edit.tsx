"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useRef, type ReactNode, type RefObject } from "react";

import { toast } from "@/components/ui/overlay";

type Section = "prices" | "details";
const PendingEdits = createContext<RefObject<Set<Section>> | null>(null);

/** หน้าแก้ฟอนต์มีสองปุ่มบันทึกแยกกัน อย่าออกจากหน้าหากยังมีข้อมูลอีกส่วนที่ไม่ได้บันทึก */
export function FontEdit({ children }: { children: ReactNode }) {
    const edits = useRef(new Set<Section>());
    return <PendingEdits.Provider value={edits}>{children}</PendingEdits.Provider>;
}

export function useFontSection(section: Section) {
    const edits = useContext(PendingEdits);
    const router = useRouter();
    function markChanged() {
        edits?.current.add(section);
    }
    function finish() {
        edits?.current.delete(section);
        if (edits?.current.size) {
            toast.info(section === "prices" ? "ยังไม่ได้บันทึกส่วนไฟล์และหน้าฟอนต์" : "ยังไม่ได้บันทึกส่วนข้อมูลและราคา");
            return;
        }
        router.replace("/admin/fonts");
    }
    return { markChanged, finish };
}
