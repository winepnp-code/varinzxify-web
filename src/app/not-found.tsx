import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
    return (
        <main id="main" className="grid min-h-[70dvh] place-items-center px-4 text-center">
            <div className="flex flex-col items-center gap-3">
                <p className="font-display text-6xl text-primary/70">404</p>
                <h1 className="text-2xl">ไม่พบหน้าที่คุณต้องการ</h1>
                <Link href="/" className={buttonVariants()}>
                    กลับหน้าแรก
                </Link>
            </div>
        </main>
    );
}
