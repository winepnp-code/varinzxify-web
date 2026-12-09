import type { Metadata } from "next";

import LoginForm from "@/components/features/auth/login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบ", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
    const { next } = await searchParams;
    // ป้องกัน open redirect: อนุญาตเฉพาะ path ภายในเว็บ
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
    return <LoginForm next={safeNext} />;
}
