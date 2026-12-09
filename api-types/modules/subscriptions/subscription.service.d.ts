import { type Actor } from '../../common/guards/actor.guard';
export declare const subscriptionService: {
    /** แพ็กเกจของฉัน + วันหมดอายุ + ปุ่มต่ออายุ */
    listMine(actor: Actor | null): Promise<{
        id: string;
        order_item_id: string;
        starts_at: string;
        expires_at: string;
        status: string;
        /** ออเดอร์ต้นทาง → หน้าเว็บลิงก์ไปดูข้อมูลการใช้งาน */
        item: {
            order_id: string;
        } | null;
        variant: {
            id: string;
            name: string;
            renewable: boolean;
            sale_price_satang: number;
            product: {
                slug: string;
                name: string;
            };
        };
    }[]>;
};
