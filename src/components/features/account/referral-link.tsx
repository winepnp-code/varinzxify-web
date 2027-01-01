import { CopyButton } from "@/components/ui/copy-button";
import { publicEnv } from "@/lib/env";

/** ลิงก์ชวนเพื่อนของบัญชีนี้ + ปุ่มคัดลอก (โดเมนจริงจาก NEXT_PUBLIC_SITE_URL) ใช้ที่ /account และ /account/referrals */
export function ReferralLink({ code }: { code: string }) {
    const link = `${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/register?ref=${code}`;
    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground max-sm:w-full">ลิงก์ชวนเพื่อน</span>
            <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1">{link}</code>
            <CopyButton text={link} label="คัดลอกลิงก์ชวนเพื่อน" done="คัดลอกลิงก์ชวนเพื่อนแล้ว" />
        </div>
    );
}
