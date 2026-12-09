import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/components/features/auth/password-forms";

export const metadata: Metadata = { title: "ลืมรหัสผ่าน", robots: { index: false } };

export default function Page() {
    return <ForgotPasswordForm />;
}
