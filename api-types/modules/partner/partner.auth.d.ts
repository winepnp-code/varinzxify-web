import { type Actor } from '../../common/guards/actor.guard';
import type { RequestContext } from '../../common/router/request-context';
export type Partner = {
    keyId: string;
    merchantId: string;
    name: string;
    actor: Actor;
};
/** คีย์ใหม่: คืนคีย์เต็มครั้งเดียว ที่เก็บลงฐานข้อมูลมีแค่ส่วนต้น (ไว้ดูว่าเป็นคีย์ไหน) กับ hash */
export declare function newKey(): {
    key: string;
    prefix: string;
    hash: string;
};
export declare function requirePartner(c: RequestContext): Promise<Partner>;
