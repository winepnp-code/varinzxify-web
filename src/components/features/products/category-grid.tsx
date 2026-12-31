import { CategoryCard, type CategoryCardData } from "./category-card";

// ตารางหมวดหมู่ 2 คอลัมน์เท่ากันทุกขนาดจอ ใช้ทั้งหน้า /categories และหน้าแรก (หมวดหมู่ยอดนิยม)
// จำนวนหมวดเป็นเลขคี่ → ใบสุดท้ายยาวเต็มแถว ไม่เหลือช่องว่างข้างๆ
export function CategoryGrid({ categories }: { categories: CategoryCardData[] }) {
    return (
        <ul className="grid auto-rows-fr grid-cols-2 gap-3 sm:gap-4">
            {categories.map((c, i) => (
                <li key={c.slug} className="last:odd:col-span-2">
                    <CategoryCard category={c} index={i} />
                </li>
            ))}
        </ul>
    );
}
