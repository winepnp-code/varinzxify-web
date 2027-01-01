import type { ReferralStatus } from "@api/modules/referrals";

/** ข้อความและสีของสถานะชวนเพื่อน ใช้ทั้ง /account/referrals และ /admin/referrals */
export const REFERRAL_STATUS: Record<ReferralStatus, { label: string; tone: "neutral" | "peach" | "lavender" | "mint" }> = {
    saving: { label: "ยอดยังไม่ครบ", tone: "neutral" },
    holding: { label: "ยอดครบ รอครบวัน", tone: "peach" },
    queued: { label: "รอรอบจ่ายเครดิต", tone: "lavender" },
    paid: { label: "ได้เครดิตแล้ว", tone: "mint" },
    stars: { label: "ได้ดาวแล้ว (แบบเดิม)", tone: "mint" },
};
