import { type Actor } from '../../common/guards/actor.guard';
import type { OmiseCharge } from '../../shared/payments/omise';
type Status = 'pending' | 'approved' | 'rejected' | 'expired' | 'reconcile';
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
        bank: boolean;
        promptpay: boolean;
        truemoney: boolean;
    }>;
    start(actor: Actor | null, input: unknown): Promise<{
        id: string;
        method: "promptpay" | "truemoney";
        amount_satang: number;
        fee_bps: number;
        fee_satang: number;
        net_satang: number;
        reference_no: string | null;
        expires_at: string | null;
        receiver_name: string | null;
        sandbox: boolean;
        exact_amount: boolean;
        status: Status;
        qr_url: string | null;
        authorize_uri: string | null;
    }>;
    status(actor: Actor | null, id: string): Promise<{
        id: string;
        method: "promptpay" | "truemoney";
        amount_satang: number;
        fee_bps: number;
        fee_satang: number;
        net_satang: number;
        reference_no: string | null;
        expires_at: string | null;
        receiver_name: string | null;
        sandbox: boolean;
        exact_amount: boolean;
        status: Status;
        qr_url: string | null;
        authorize_uri: string | null;
    }>;
};
export {};
