"use client";

import { useEffect } from "react";

// Supabase อาจส่งกลับหน้าแรกเมื่อปลายทางที่อนุญาตไว้เป็นโดเมนหลัก
export default function InviteRedirect() {
    useEffect(() => {
        function forwardLink() {
            const { pathname, hash } = window.location;
            if (pathname !== "/" || !hash) return;
            const params = new URLSearchParams(hash.slice(1));
            if (params.get("error_code") === "otp_expired") window.location.replace("/forgot-password?error=link_expired");
            else if (params.get("type") === "invite") window.location.replace("/auth/accept-invite" + hash);
            else if (params.get("type") === "recovery") window.location.replace("/reset-password" + hash);
        }
        forwardLink();
        window.addEventListener("hashchange", forwardLink);
        return () => window.removeEventListener("hashchange", forwardLink);
    }, []);
    return null;
}
