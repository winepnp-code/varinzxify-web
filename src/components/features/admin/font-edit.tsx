"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useRef, useState, type ReactNode, type RefObject } from "react";

import { toast } from "@/components/ui/overlay";

type Section = "prices" | "details";
type Bundle = { enabled: boolean; ids: string[] };
const FontEditContext = createContext<{
    edits: RefObject<Set<Section>>;
    bundle: Bundle;
    setBundle: (bundle: Bundle) => void;
} | null>(null);

/** หน้าแก้ฟอนต์มีสองปุ่มบันทึกแยกกัน อย่าออกจากหน้าหากยังมีข้อมูลอีกส่วนที่ไม่ได้บันทึก */
export function FontEdit({ children, initialBundle }: { children: ReactNode; initialBundle: Bundle }) {
    const edits = useRef(new Set<Section>());
    const [bundle, setBundle] = useState(initialBundle);
    return <FontEditContext.Provider value={{ edits, bundle, setBundle }}>{children}</FontEditContext.Provider>;
}

export function useFontBundle() {
    const edit = useContext(FontEditContext);
    if (!edit) throw new Error("FontSetup requires FontEdit");
    return edit;
}

export function useFontSection(section: Section) {
    const edit = useContext(FontEditContext);
    const edits = edit?.edits;
    // ทั้งสองส่วนใช้รายการเดียวกัน ป้องกันการบันทึกขณะยังไม่ได้เลือกฟอนต์
    const bundleMissing = Boolean(edit?.bundle.enabled && !edit.bundle.ids.length);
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
    return { markChanged, finish, bundleMissing };
}
