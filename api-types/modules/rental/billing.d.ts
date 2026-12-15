import { queryFeelFreePay } from '../payments/feelfreepay.client';
export declare function controlOnly(): void;
export declare function requireReady(): Promise<void>;
export declare function createQr(owner: string, bill: string): Promise<{
    reference: string;
    qr: string;
    expires: string;
}>;
type Txn = Awaited<ReturnType<typeof queryFeelFreePay>>[number];
export declare function validTxn(tx: Txn, ref: string, bill: string, amount: number): boolean;
export declare function reconcile(reference: string, owner?: string, provider?: string): Promise<{
    paid: boolean;
}>;
export declare function rentalNotice(body: unknown, verify: boolean): Promise<{
    referenceNo: string;
    ffpReferenceNo: string;
    resultCode: string;
} | {
    ok: boolean;
}>;
export declare function rentalCycle(): Promise<{
    checked: number;
    notices: number;
    errors: number;
}>;
export {};
