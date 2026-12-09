"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";

/** Error Boundary ระดับหน้า — ไม่มีหน้าขาว ไม่แสดงรายละเอียดภายในระบบ */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        // ส่งไป Sentry ได้ที่นี่ (Sentry.captureException(error))
        console.error(error.digest ?? error.message);
    }, [error]);
    return (
        <div className="container-page max-w-xl py-16">
            <ErrorState hint={`กรุณาลองใหม่อีกครั้ง${error.digest ? ` (รหัสอ้างอิง ${error.digest})` : ""}`}>
                <Button onClick={reset}>ลองอีกครั้ง</Button>
            </ErrorState>
        </div>
    );
}
