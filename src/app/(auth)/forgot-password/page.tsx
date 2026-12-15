import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/components/features/auth/password-forms";

export const metadata: Metadata = { title: "ลืมรหัสผ่าน", robots: { index: false } };

/** ?error=link_expired มาจาก /auth/confirm เมื่อลิงก์ตั้งรหัสใหม่หมดอายุ/ใช้ไปแล้ว */
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
    const { error } = await searchParams;
    return <ForgotPasswordForm linkExpired={error === "link_expired"} />;
}
