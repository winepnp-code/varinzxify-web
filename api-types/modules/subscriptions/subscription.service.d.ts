import { type Actor } from '../../common/guards/actor.guard';
export declare const subscriptionService: {
    /** แพ็กเกจของฉัน + วันหมดอายุ + ปุ่มต่ออายุ */
    listMine(actor: Actor | null): Promise<{
        id: string;
        order_item_id: string;
        starts_at: string;
        expires_at: string;
        status: string;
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
