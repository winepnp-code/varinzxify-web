"use client";

import { SocialButton } from "@/components/ui/social-button";
import { getBrowserClient } from "@/lib/supabase/client";

export default function GoogleButton({ next = "/account" }: { next?: string }) {
    return (
        <SocialButton
            brand="google"
            size="lg"
            onClick={() =>
                getBrowserClient().auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
                })
            }
        >
            ดำเนินการต่อด้วย Google
        </SocialButton>
    );
}
