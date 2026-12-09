import { type Actor } from '../../common/guards/actor.guard';
export declare const productPermissions: {
    /** อ่านสินค้าที่เปิดขาย: ทุกคน */
    read: (_actor: Actor | null) => boolean;
    manage: (actor: Actor | null) => Actor;
    /** ต้นทุนเห็นเฉพาะผู้มีสิทธิ์รายงานการเงิน */
    viewCost: (actor: Actor | null) => boolean;
};
