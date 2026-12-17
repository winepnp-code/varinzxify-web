import type { Metadata } from "next";

import EmailPasswordLink from "@/app/auth/accept-invite/invite-form";

export const metadata: Metadata = { title: "ตั้งรหัสผ่านใหม่", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ verified?: string }> }) {
    return <EmailPasswordLink kind="recovery" verified={(await searchParams).verified === "1"} />;
}
