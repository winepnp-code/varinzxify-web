import type { Metadata } from "next";
import { getSettings } from "@/lib/data";

import EmailPasswordLink from "./invite-form";

export const metadata: Metadata = { title: "คำเชิญเจ้าของร้าน", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ verified?: string }> }) {
    return (
        <main className="grid min-h-dvh place-items-center bg-background px-4">
            <section className="w-full max-w-md space-y-4 rounded-3xl border bg-card p-7">
                <p className="font-semibold text-primary">{(await getSettings()).store.name} · เจ้าของร้าน</p>
                <EmailPasswordLink kind="invite" verified={(await searchParams).verified === "1"} />
            </section>
        </main>
    );
}
