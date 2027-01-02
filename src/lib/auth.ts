import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { ApiError, hasAccessToken } from "@/lib/api/client";
import { accountApi } from "@/lib/api/endpoints";
import type { MeView, Permission, RoleCode } from "@/lib/validators/access";

/** The signed-in user as the API sees them. Only used to decide what to show: the API enforces every permission itself. */
export interface Actor {
    ownerInvitePending?: boolean;
    userId: string;
    email: string | null;
    roles: RoleCode[];
    permissions: ReadonlySet<Permission>;
    mfaRequired: boolean;
}

const toActor = (me: MeView): Actor => ({ ...me, permissions: new Set(me.permissions) });

/** Current user from the session cookie, verified by the API (GET /api/v1/me); null when signed out */
export const getActor = cache(async (): Promise<Actor | null> => {
    if (!(await hasAccessToken())) return null;
    try {
        return toActor(await accountApi.me());
    } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        // บัญชีถูกระงับระหว่างที่ยังมีเซสชันอยู่
        if (err instanceof ApiError && err.code === "banned") redirect("/banned");
        throw err;
    }
});

export async function requireActor(next = "/account"): Promise<Actor> {
    const actor = await getActor();
    if (!actor) redirect(`/login?next=${encodeURIComponent(next)}`);
    return actor;
}

export function canAccessBackOffice(actor: Actor | null): boolean {
    return actor?.roles.some((role) => role === "super_admin" || role === "admin" || role === "secretary") ?? false;
}

/** หลังบ้าน: ตรวจบทบาท (และ 2FA ของ super admin) ก่อนตรวจสิทธิ์รายเมนู */
export async function requireStaff(permission?: Permission | readonly Permission[]): Promise<Actor> {
    const actor = await requireActor("/admin");
    if (actor.ownerInvitePending) redirect("/auth/owner-setup");
    if (!canAccessBackOffice(actor)) redirect("/account");
    // super admin ต้องยืนยัน 2FA ก่อนเข้าหลังบ้าน (admin / เลขาไม่ต้อง) (เปิดใช้ที่ ตั้งค่าบัญชี → ความปลอดภัย)
    if (actor.mfaRequired) redirect("/account/settings?mfa=required");
    if (
        permission &&
        !(typeof permission === "string"
            ? actor.permissions.has(permission)
            : permission.some((p) => actor.permissions.has(p)))
    ) redirect("/admin?denied=1");
    return actor;
}

/**
 * ตรวจสิทธิ์หลังบ้านไปพร้อมกับโหลดข้อมูลของหน้า (เดิมรอตรวจเสร็จก่อนค่อยโหลด = เสียเวลา 1 รอบทุกหน้า)
 *   ใช้: const rows = await staffData("orders.manage", adminApi.orders(sp));
 * ปลอดภัยเท่าเดิม: API ตรวจสิทธิ์เองทุกคำขอ และไม่มีสิทธิ์ = พาออกก่อนใช้ข้อมูลเสมอ
 */
export async function staffData<T>(permission: Parameters<typeof requireStaff>[0], data: Promise<T>): Promise<T> {
    data.catch(() => undefined); // ไม่มีสิทธิ์: redirect ด้านล่างมาก่อน error ของ API
    await requireStaff(permission);
    return data;
}

/** แบบเดียวกันสำหรับหน้าของลูกค้าที่ต้องล็อกอิน (next = หน้าที่กลับมาหลังล็อกอิน) */
export async function memberData<T>(next: string, data: Promise<T>): Promise<T> {
    data.catch(() => undefined);
    await requireActor(next);
    return data;
}
