import type { HomeSectionKey } from "@/lib/validators/access";

/**
 * ส่งลำดับ/เปิดปิด Section ที่ยังไม่บันทึก ไปให้หน้าพรีวิวผ่าน URL (?sections=hero:1,faq:0)
 * ฝั่งส่ง = components/features/admin/home-live-preview.tsx · ฝั่งรับ = app/home-design-preview/page.tsx
 */
export function encodeSections(rows: { key: string; enabled: boolean }[]) {
    return rows.map(({ key, enabled }) => `${key}:${enabled ? 1 : 0}`).join(",");
}

/** ทับลำดับจาก URL ลงบน Section จริง · ชื่อที่ไม่รู้จักถูกข้าม ส่วนที่ไม่ได้ส่งมาใช้ค่าเดิมและต่อท้าย */
export function applySections<T extends { key: HomeSectionKey; enabled: boolean; sort: number }>(
    sections: T[],
    param: string | string[] | undefined,
): T[] {
    if (typeof param !== "string" || !param || param.length > 1500) return sections;
    const draft = new Map(param.split(",").map((item, i) => {
        const [key, on] = item.split(":");
        return [key, { enabled: on === "1", sort: i + 1 }] as const;
    }));
    return sections.map((section) => ({
        ...section,
        ...(draft.get(section.key) ?? { sort: draft.size + section.sort }),
    }));
}
