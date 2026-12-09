"use client";

import { Button } from "@/components/ui/button";
import { getBrowserClient } from "@/lib/supabase/client";

export default function GoogleButton({ next = "/account" }: { next?: string }) {
    return (
        <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() =>
                getBrowserClient().auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
                })
            }
        >
            ดำเนินการต่อด้วย Google
        </Button>
    );
}
