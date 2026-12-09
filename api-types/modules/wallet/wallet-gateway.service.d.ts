import { type Actor } from '../../common/guards/actor.guard';
import type { OmiseCharge } from '../../shared/payments/omise';
type Status = 'pending' | 'approved' | 'rejected';
export declare function missingGatewayTable(error: {
    code: string;
    message: string;
} | null): boolean;
export declare function reconcileWalletCharge(charge: OmiseCharge): Promise<{
    id: string;
    status: Status;
} | null>;
export declare const walletGatewayService: {
    methods(actor: Actor | null): Promise<{
        promptpay: boolean;
        truemoney: boolean;
    }>;
    start(actor: Actor | null, input: unknown): Promise<{
        id: string;
        method: "promptpay" | "truemoney";
        amount_satang: number;
        status: Status;
        qr_url: string | null;
        authorize_uri: string | null;
    }>;
    status(actor: Actor | null, id: string): Promise<{
        id: string;
        method: "promptpay" | "truemoney";
        amount_satang: number;
        status: Status;
        qr_url: string | null;
        authorize_uri: string | null;
    }>;
};
export {};
