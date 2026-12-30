import { redirect } from "next/navigation";

/** หน้ารวมลิงก์เดิม: ทุกเรื่องอยู่เป็นแท็บในเมนู หน้าร้าน แล้ว (admin-menu.ts) · ลิงก์เก่ายังใช้ได้ พาไปหน้าคำถามที่พบบ่อย */
export default function AdminContent() {
    redirect("/admin/r/faqs");
}
