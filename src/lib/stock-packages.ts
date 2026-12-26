import type { premiumApi } from "@/lib/api/endpoints";
import type { TemplateField } from "@/lib/premium";

/**
 * แพ็กเกจของสินค้าเดียวกัน สำหรับช่อง «ประเภทสตรีม» ในฟอร์มลงสต๊อก (stock-intake.tsx)
 *   ใช้ที่ app/admin/products/[id]/stock และ app/admin/premium?tab=stock
 */
export interface StockPackage {
    id: string;
    name: string;
    delivery_mode: string;
    duration_days: number | null;
    available: number;
    /** ช่องของแม่แบบ · null = ยังไม่ได้เลือกชนิดข้อมูล */
    fields: TemplateField[] | null;
}
export interface StockTemplate {
    id: string;
    name: string;
    fields: TemplateField[];
}

/** แบบฟอร์มเริ่มต้นของแพ็กเกจที่ยังไม่เคยเลือก: มีรหัสผ่าน + เลขจอ → มีรหัสผ่าน → ตัวแรก */
export function defaultTemplate(templates: StockTemplate[]) {
    const has = (t: StockTemplate, kind: string) => t.fields.some((f) => f.audience === "stock" && f.kind === kind);
    return (
        templates.find((t) => has(t, "password") && has(t, "slot")) ?? templates.find((t) => has(t, "password")) ?? templates[0]
    );
}

type Variants = Awaited<ReturnType<typeof premiumApi.variants>>;

export function stockPackages(variants: Variants, templates: StockTemplate[], productId: string): StockPackage[] {
    return variants
        .filter((v) => v.product_id === productId)
        .map((v) => ({
            id: v.id,
            name: v.name,
            delivery_mode: v.delivery_mode,
            duration_days: v.duration_days,
            available: v.available,
            fields: templates.find((t) => t.id === v.form_template_id)?.fields ?? null,
        }));
}
