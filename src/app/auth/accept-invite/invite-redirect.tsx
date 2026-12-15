"use client";

import { useEffect } from "react";

// Supabase อาจส่งกลับหน้าแรกเมื่อปลายทางที่อนุญาตไว้เป็นโดเมนหลัก
export default function InviteRedirect() {
    useEffect(() => {
        const { pathname, hash } = window.location;
        if (pathname === "/" && new URLSearchParams(hash.slice(1)).get("type") === "invite") {
            window.location.replace("/auth/accept-invite" + hash);
        }
    }, []);
    return null;
}
