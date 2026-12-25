/**
 * ตำแหน่งของสมาชิก + กติกาว่าแอดมินคนนี้ทำอะไรกับสมาชิกคนนี้ได้บ้าง
 * ใช้ที่: หน้ารายชื่อสมาชิก (app/admin/customers/page.tsx) · หน้าสมาชิก ([id]/page.tsx) · member-manage.tsx
 * ที่นี่ใช้แค่ซ่อน/แสดงปุ่ม · ตัวตรวจสิทธิ์จริงอยู่ที่ API (users/member.service.ts)
 */
export type MemberRole = "customer" | "reseller" | "secretary" | "admin";

/** ตำแหน่งที่เลือกได้ในช่อง "ตำแหน่ง" + คำอธิบายสั้น */
export const MEMBER_ROLES: { value: MemberRole; label: string; hint: string }[] = [
    { value: "customer", label: "ลูกค้า (User)", hint: "ซื้อราคาปกติ เข้าหลังบ้านไม่ได้" },
    { value: "reseller", label: "ตัวแทน (Reseller)", hint: "ซื้อราคาตัวแทน เข้าหลังบ้านไม่ได้" },
    { value: "secretary", label: "เลขา (Secretary)", hint: "เข้าหลังบ้านได้ตามสิทธิ์ของเลขา" },
    { value: "admin", label: "แอดมิน (Admin)", hint: "เข้าหลังบ้านได้ตามสิทธิ์ของแอดมิน" },
];

type Tone = "pink" | "lavender" | "mint" | "peach" | "neutral";

/** ตำแหน่งหลักที่แสดง (คนหนึ่งมีได้หลายบทบาทในฐานข้อมูล → เลือกตัวสูงสุด) */
export function mainRole(roles: string[]): { value: string; label: string; tone: Tone } {
    if (roles.includes("super_admin")) return { value: "super_admin", label: "เจ้าของร้าน (Super Admin)", tone: "pink" };
    if (roles.includes("admin")) return { value: "admin", label: "แอดมิน (Admin)", tone: "peach" };
    if (roles.includes("secretary")) return { value: "secretary", label: "เลขา (Secretary)", tone: "lavender" };
    if (roles.includes("reseller")) return { value: "reseller", label: "ตัวแทน (Reseller)", tone: "mint" };
    return { value: "customer", label: "ลูกค้า (User)", tone: "neutral" };
}

export interface MemberAccess {
    /** ปรับยอดเงิน (เจ้าของร้านปรับได้ทุกคนรวมตัวเอง · ทีมงานอื่นปรับยอดตัวเองไม่ได้) */
    balance: boolean;
    /** เปลี่ยนตำแหน่ง */
    role: boolean;
    /** ตั้งเป็นเลขา/แอดมินได้ (Super Admin) */
    staff: boolean;
    /** ลบสมาชิก */
    remove: boolean;
}

export function memberAccess(
    actor: { userId: string; roles: readonly string[]; permissions: { has(code: string): boolean } },
    member: { id: string; roles: string[] },
): MemberAccess {
    const self = actor.userId === member.id;
    const manage = actor.permissions.has("customers.manage") && !self;
    const isStaff = member.roles.some((r) => r !== "customer" && r !== "reseller");
    return {
        balance:
            actor.roles.includes("super_admin") ||
            (!self && (manage || actor.permissions.has("wallet.manage"))),
        role:
            manage && !member.roles.includes("super_admin") && (!isStaff || actor.roles.includes("super_admin")),
        staff: actor.permissions.has("staff.manage"),
        remove: manage && !isStaff,
    };
}
