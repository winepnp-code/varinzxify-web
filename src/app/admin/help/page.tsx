import { PenLine } from "lucide-react";
import Link from "next/link";

import { AdminHeader } from "@/components/features/admin/ui";
import HelpCenter from "@/components/features/help/help-center";
import { buttonVariants } from "@/components/ui/button";
import { TOPICS } from "@/content/guides/topics";
import { requireStaff } from "@/lib/auth";
import { loadGuides, toCards } from "@/lib/help";

export const metadata = { title: "คู่มือการใช้งาน" };

/**
 * ศูนย์คู่มือหลังบ้าน (/admin/help)
 * เนื้อหา = src/content/guides (ในโค้ด) + บทความของร้าน (/admin/help/articles) กรองตามสิทธิ์ของคนที่เปิด ← lib/help.ts
 * บทความเดียว: ./[slug]/page.tsx · ฉบับไฟล์สรุป: varinzxify-client/docs/USER_GUIDE.md
 */
export default async function AdminHelp() {
    const actor = await requireStaff();
    const guides = await loadGuides("admin", actor.permissions);

    return (
        <div className="max-w-6xl">
            <AdminHeader
                title="คู่มือการใช้งาน"
                subtitle="พิมพ์สิ่งที่อยากทำ แล้วกด «พาไปดู» ให้ระบบชี้ปุ่มบนหน้าจริง"
                actions={
                    actor.permissions.has("content.manage") && (
                        <Link
                            href="/admin/help/articles"
                            className={buttonVariants({ size: "sm", variant: "outline" })}
                            data-guide="help.articles"
                        >
                            <PenLine aria-hidden="true" /> บทความของร้าน
                        </Link>
                    )
                }
            />
            <HelpCenter
                cards={toCards(guides)}
                topics={TOPICS.admin}
                basePath="/admin/help"
                placeholder="อยากทำอะไร เช่น ตรวจสลิป เติมสต๊อก Telegram"
            />
        </div>
    );
}
