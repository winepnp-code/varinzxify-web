import type { Metadata } from "next";

import { RegisterForm } from "@/components/features/auth/register-form";

export const metadata: Metadata = { title: "สมัครสมาชิก", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
    const { ref } = await searchParams;
    return <RegisterForm referralCode={ref && /^[A-Z0-9]{8}$/.test(ref) ? ref : undefined} />;
}
