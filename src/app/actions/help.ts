"use server";

import { revalidatePath } from "next/cache";

import { FILE_GUIDES } from "@/content/guides";
import { helpApi } from "@/lib/api/endpoints";
import type { HelpArticleInput } from "@api/modules/help";

import { type ActionResult, run } from "./result";

/**
 * บันทึก/ลบบทความคู่มือของร้าน (หน้า /admin/help/articles)
 * API ตรวจสิทธิ์ content.manage และรูปแบบ block ซ้ำทุกครั้ง (varinzxify-api/src/modules/help)
 */
function refresh() {
    revalidatePath("/admin/help", "layout");
    revalidatePath("/help", "layout");
}

export async function saveHelpArticle(
    id: string | null,
    input: HelpArticleInput,
): Promise<ActionResult<{ id: string }>> {
    // slug ซ้ำกับคู่มือในโค้ด = บทความของร้านจะถูกซ่อน (คู่มือในโค้ดชนะ) จึงไม่ให้ตั้งตั้งแต่แรก
    if (FILE_GUIDES.some((g) => g.audience === input.audience && g.slug === input.slug)) {
        return { ok: false, code: "slug_taken", message: "ชื่อลิงก์ (slug) นี้ซ้ำกับคู่มือของระบบ กรุณาตั้งชื่ออื่น" };
    }
    return run(async () => {
        const saved = id ? await helpApi.update(id, input) : await helpApi.create(input);
        refresh();
        return { id: saved.id };
    });
}

export async function deleteHelpArticle(id: string): Promise<ActionResult> {
    return run(async () => {
        await helpApi.remove(id);
        refresh();
        return undefined;
    });
}
