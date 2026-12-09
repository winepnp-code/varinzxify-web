import { type Actor } from '../../common/guards/actor.guard';
export declare const mockGameDeliveryEnabled: () => boolean;
export declare function oneGameDelivery<T>(value: T | T[] | null | undefined): T | null;
export declare function runGameDelivery(): Promise<{
    processed: number;
}>;
export declare function gameDeliveryQueue(actor: Actor | null): Promise<{
    mockEnabled: boolean;
    jobs: {
        order_item_id: string;
        status: 'review' | 'queued' | 'processing';
        attempts: number;
        provider_reference: string | null;
        review_reason: string | null;
        item: {
            order: {
                id: string;
                order_no: string;
            };
        };
    }[];
}>;
