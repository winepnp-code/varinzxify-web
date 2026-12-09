import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <main
            id="main"
            className="grid min-h-dvh place-items-center bg-gradient-to-b from-pastel-pink/60 to-background px-4 py-10"
        >
            <div className="w-full max-w-md">
                <Link href="/" className="mb-6 block text-center font-display text-2xl font-semibold">
                    varinzxify
                </Link>
                <div className="rounded-[1.75rem] border border-border bg-card p-6 shadow-[0_10px_40px_rgb(63_42_55/0.06)] sm:p-8">
                    {children}
                </div>
            </div>
        </main>
    );
}
