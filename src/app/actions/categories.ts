"use server";

import { revalidatePath } from "next/cache";

import { categoryAdminApi } from "@/lib/api/endpoints";
import type { CategoryCreate, CategoryFlags } from "@api/modules/categories";

import { type ActionResult, run } from "./result";

/**
 * จัดการหมวดหมู่แบบต้นไม้ (หน้า /admin/categories)
 * กติกาต้นไม้ (กันวน, ลึก 3 ชั้น, หมวดที่มีสินค้า) ตรวจที่ฐานข้อมูล ← varinzxify-api/src/modules/categories/README.md
 */
function refresh() {
    revalidatePath("/admin/categories");
    revalidatePath("/categories", "layout");
    revalidatePath("/");
}

async function act<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
    const res = await run(fn);
    if (res.ok) refresh();
    return res;
}

export async function createCategory(input: CategoryCreate): Promise<ActionResult<{ id: string }>> {
    return act(async () => ({ id: (await categoryAdminApi.create(input)).id }));
}

export async function moveCategory(id: string, parentId: string | null): Promise<ActionResult> {
    return act(async () => {
        await categoryAdminApi.move(id, parentId);
        return undefined;
    });
}

export async function reorderCategories(ids: string[], featured: boolean): Promise<ActionResult> {
    return act(async () => {
        await categoryAdminApi.reorder(ids, featured);
        return undefined;
    });
}

export async function setCategoryFlags(id: string, flags: CategoryFlags): Promise<ActionResult> {
    return act(async () => {
        await categoryAdminApi.flags(id, flags);
        return undefined;
    });
}
