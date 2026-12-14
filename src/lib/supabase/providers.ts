import "server-only";

import { AUTH_PROVIDERS, type AuthProvider } from "@/lib/auth-providers";
import { publicEnv, socialSignInEnabled } from "@/lib/env";

// Supabase เปิดแต่ละช่องทางหลังเจ้าของร้านตั้งค่า OAuth แล้ว ตรวจเฉพาะสถานะสาธารณะ
export async function connectedProviders(): Promise<AuthProvider[] | null> {
    if (!socialSignInEnabled) return [];
    try {
        const res = await fetch(`${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
            headers: { apikey: publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
            next: { revalidate: 60 },
            signal: AbortSignal.timeout(2500),
        });
        if (!res.ok) return null;
        const { external } = await res.json();
        if (!external) return null;
        return AUTH_PROVIDERS.filter((provider) => external[provider] === true);
    } catch {
        // โหลดสถานะไม่ได้ยังต้องแสดงฟอร์มเข้าด้วยรหัสผ่าน
        return null;
    }
}
