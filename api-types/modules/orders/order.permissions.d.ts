import type { Actor } from '../../common/guards/actor.guard';
export declare const orderPermissions: {
    /** เจ้าของเห็นคำสั่งซื้อตัวเอง พนักงานที่มีสิทธิ์ orders.manage เห็นทั้งหมด */
    canView(actor: Actor | null, order: {
        user_id: string | null;
    }): boolean;
};
