import type { CreditRules } from './credit-rules';
export declare const qrProviders: readonly ['feelfreepay', 'feelfreepay_sandbox', 'fluxgate'];
type Provider = (typeof qrProviders)[number];
export type CreditQr = {
    id: string;
    amount_satang: number;
    fee_bps: number;
    fee_satang: number;
    method: 'promptpay';
    status: 'pending' | 'approved' | 'rejected' | 'expired' | 'reconcile';
    provider: Provider;
    provider_charge_id: string;
    qr_url: string | null;
    receiver_name: string;
    expires_at: string;
    created_at: string;
    checked_at: string | null;
};
export declare const creditQrFields = "id, amount_satang, fee_bps, fee_satang, method, status, provider, provider_charge_id, qr_url, receiver_name, expires_at, created_at, checked_at";
export declare function creditQrReady(rules: CreditRules): Promise<boolean>;
export declare function creditQrView(row: CreditQr): {
    id: string;
    method: "promptpay";
    status: "approved" | "expired" | "pending" | "reconcile" | "rejected";
    amount_satang: number;
    fee_bps: number;
    fee_satang: number;
    net_satang: number;
    receiver_name: string;
    reference_no: string;
    expires_at: string;
    qr_url: string | null;
    authorize_uri: null;
    sandbox: boolean;
    exact_amount: boolean;
};
/** กดซ้ำด้วยคำขอเดิม: ยอดต้องตรง · FluxGate เติมเศษสตางค์ จึงต่างได้ไม่ถึง 1 บาท */
export declare const sameTopupAmount: (row: Pick<CreditQr, 'amount_satang' | 'provider'>, amount: number) => boolean;
/** FluxGate รับเงินให้ร้านไม่ได้ → แจ้งร้านทาง Telegram/Discord สาเหตุเดียวกันไม่เกินชั่วโมงละครั้ง */
export declare function alertFluxgatePayment(code: string): Promise<void>;
export declare function createCreditQr(userId: string, provider: Provider, rules: CreditRules, fee: {
    amount_satang: number;
    fee_bps: number;
    fee_satang: number;
}, requestId?: string): Promise<{
    id: string;
    method: "promptpay";
    status: "approved" | "expired" | "pending" | "reconcile" | "rejected";
    amount_satang: number;
    fee_bps: number;
    fee_satang: number;
    net_satang: number;
    receiver_name: string;
    reference_no: string;
    expires_at: string;
    qr_url: string | null;
    authorize_uri: null;
    sandbox: boolean;
    exact_amount: boolean;
}>;
/** webhook ของ FluxGate แจ้งบิล (robux/fluxgate.webhook.ts) → ถามผลจริงก่อนเสมอ · ไม่รู้จักบิล = ข้าม */
export declare function reconcileFluxgateBill(code: string): Promise<void>;
export declare function reconcileCreditQr(row: CreditQr, external?: string): Promise<CreditQr>;
export declare function isCreditQrNotice(payload: unknown): boolean;
export declare function verifyCreditQr(payload: unknown): Promise<{
    resultCode: string;
    referenceNo: string;
    ffpReferenceNo: string;
}>;
export declare function confirmCreditQr(payload: unknown): Promise<void>;
export {};
