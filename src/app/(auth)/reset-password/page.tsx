import type { Metadata } from "next";

import { ResetPasswordForm } from "@/components/features/auth/password-forms";

export const metadata: Metadata = { title: "ตั้งรหัสผ่านใหม่", robots: { index: false } };

export default function Page() {
    return <ResetPasswordForm />;
}
