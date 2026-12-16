import { notFound } from "next/navigation";

import { AdminHeader } from "@/components/features/admin/ui";
import ArticleEditor from "@/components/features/help/article-editor";
import { ApiError } from "@/lib/api/client";
import { helpApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "เขียนบทความคู่มือ" };

/** สร้าง (/admin/help/articles/new) หรือแก้บทความคู่มือของร้าน → ตัวแก้ components/features/help/article-editor.tsx */
export default async function EditHelpArticle({ params }: { params: Promise<{ id: string }> }) {
    await requireStaff("content.manage");
    const { id } = await params;
    const article =
        id === "new"
            ? null
            : await helpApi.get(id).catch((err) => {
                  if (err instanceof ApiError && err.status === 404) notFound();
                  throw err;
              });

    return (
        <div className="max-w-6xl">
            <AdminHeader
                title={article ? "แก้บทความคู่มือ" : "เขียนบทความคู่มือ"}
                subtitle="เขียนทีละส่วน ดูตัวอย่างด้านขวา แล้วเลือก «เผยแพร่» เมื่อพร้อม"
            />
            <ArticleEditor article={article} />
        </div>
    );
}
