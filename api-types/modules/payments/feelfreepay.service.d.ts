import { type Actor } from '../../common/guards/actor.guard';
export declare function startFeelFreePay(orderId: string, amountSatang: number, expiresAt: Date): Promise<{
    type: 'qr';
    qr_url: string;
    expires_at: string;
} | {
    type: 'paid';
} | null>;
export declare function pollFeelFreePay(orderId: string): Promise<boolean | null>;
export declare function checkFeelFreePayAsAdmin(actor: Actor | null, orderId: string): Promise<{
    paid: boolean;
}>;
export declare function confirmFeelFreePay(payload: unknown): Promise<void>;
export declare function verifyFeelFreePay(payload: unknown): Promise<{
    resultCode: string;
    referenceNo: string;
    ffpReferenceNo: string;
}>;
