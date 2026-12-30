import Link from "next/link";

import { AdminHeader } from "@/components/features/admin/ui";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "เนื้อหาเว็บไซต์" };
const LINKS = [
    { href: "/admin/r/faqs", title: "คำถามที่พบบ่อย (FAQ)", hint: "เพิ่ม/แก้/เรียงลำดับคำถาม" },
    { href: "/admin/settings/home_text", title: "แบบแบนเนอร์หลัก", hint: "เลือกแบบสไลด์/คลาสสิก + ข้อความหน้าแรก" },
    { href: "/admin/settings/legal", title: "ข้อกำหนดและนโยบายความเป็นส่วนตัว", hint: "เขียนด้วย Markdown" },
    { href: "/admin/sections", title: "Section หน้าแรก", hint: "เปิด/ปิดและลากเรียงลำดับ" },
    { href: "/admin/r/banners", title: "แบนเนอร์", hint: "Hero และ Promotional Banner" },
    { href: "/admin/r/announcements", title: "ประกาศร้าน", hint: "ป๊อปอัปแบบรูป/ข้อความ และแถบประกาศด้านบน" },
    { href: "/admin/r/site_updates", title: "ประกาศและอัปเดตเว็บ", hint: "รายการที่แสดงในกระดิ่งแจ้งเตือน" },
];

export default async function AdminContent() {
    await requireStaff("content.manage");
    return (
        <>
            <AdminHeader title="เนื้อหาเว็บไซต์" subtitle="แก้เนื้อหาทั้งหมดได้โดยไม่ต้องแก้โค้ด" />
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {LINKS.map((l) => (
                    <li key={l.href}>
                        <Link
                            href={l.href}
                            className="block h-full rounded-2xl border border-border bg-card shadow-sm p-5 hover:border-primary"
                        >
                            <p className="font-medium">{l.title}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{l.hint}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </>
    );
}
