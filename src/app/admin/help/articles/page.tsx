import { AdminHeader, DataTable, dt, NewButton, StatusBadge } from "@/components/features/admin/ui";
import { topicLabel } from "@/content/guides/topics";
import { helpApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "บทความคู่มือของร้าน" };

type Row = Awaited<ReturnType<typeof helpApi.all>>[number];

/**
 * บทความคู่มือที่ร้านเขียนเอง (ตาราง help_articles ← varinzxify-api/src/modules/help)
 * แสดงรวมกับคู่มือของระบบที่ /admin/help และ /help · แก้ที่ ./[id] (new = สร้างใหม่)
 */
export default async function HelpArticles() {
    await requireStaff("content.manage");
    const rows = await helpApi.all();
    return (
        <div className="max-w-5xl">
            <AdminHeader
                title="บทความคู่มือของร้าน"
                subtitle="เขียนวิธีใช้เพิ่มเองให้ทีมงานหรือลูกค้า เช่น กติกาในทีม ขั้นตอนรับเคลมของร้าน"
                actions={<NewButton href="/admin/help/articles/new" label="เขียนบทความ" guide="help.new-article" />}
            />
            <DataTable<Row>
                rows={rows}
                rowHref={(r) => `/admin/help/articles/${r.id}`}
                empty="ยังไม่มีบทความของร้าน กด «เขียนบทความ» เพื่อเริ่ม"
                columns={[
                    { label: "ชื่อเรื่อง", cell: (r) => r.title },
                    { label: "ผู้อ่าน", cell: (r) => (r.audience === "admin" ? "ทีมงาน" : "ลูกค้า") },
                    { label: "หัวข้อ", cell: (r) => topicLabel(r.audience, r.topic) },
                    {
                        label: "สถานะ",
                        cell: (r) => (
                            <StatusBadge
                                value={r.status === "published"}
                                label={r.status === "published" ? "เผยแพร่" : "ฉบับร่าง"}
                            />
                        ),
                    },
                    { label: "แก้ล่าสุด", cell: (r) => dt(r.updated_at) },
                ]}
            />
        </div>
    );
}
