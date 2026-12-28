export declare const ORDER_GROUPS: readonly ['app', 'line', 'robux', 'topup', 'font', 'discord'];
export type OrderGroup = (typeof ORDER_GROUPS)[number];
/** สินค้าชิ้นนี้อยู่หมวดไหน */
export declare function orderGroupOf(p: {
    slug: string;
    kind?: string;
    category_slug?: string | null;
}): OrderGroup;
/** ส่วนที่ต่อท้าย select ของ orders เพื่อกรองตามหมวด (ใช้ alias แยก → items ยังแสดงครบทุกชิ้นของคำสั่งซื้อที่ปนหลายหมวด) */
export declare const GROUP_MATCH = ", in_group:order_items!inner(id, variant:product_variants!inner(product:products!inner(slug, kind, category:categories!inner(slug))))";
export declare function filterGroup<Q extends {
    filter(column: string, operator: string, value: unknown): Q;
}>(query: Q, group: OrderGroup): Q;
