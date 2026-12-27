import type { DeliveryJob, GameProvider } from '../game-topup/game-provider';
/** งานนี้เป็นของร้านหลักไหม: ส่งไปแล้ว = ถามที่เดิมเสมอ · งานใหม่ = เฉพาะเติมเกมที่เปิดใช้ร้านหลัก */
export declare const isMainShopJob: (job: Pick<DeliveryJob, 'reference' | 'sku'>) => boolean;
export declare const mainShopProvider: GameProvider;
