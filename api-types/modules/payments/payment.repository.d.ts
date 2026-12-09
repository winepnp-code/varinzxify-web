export declare const paymentRepository: {
    create(row: {
        order_id: string;
        method: string;
        provider: string;
        amount_satang: number;
        provider_charge_id?: string | null;
        qr_url?: string | null;
        authorize_uri?: string | null;
        expires_at?: string | null;
    }): Promise<{
        id: string;
    }>;
    byChargeId(chargeId: string): Promise<{
        id: string;
        order_id: string;
        amount_satang: number;
        status: string;
    } | null>;
    markPaid(orderId: string, paymentId: string, amount: number): Promise<boolean>;
    setStatus(paymentId: string, status: 'failed' | 'expired' | 'refunded'): Promise<void>;
    releaseOrder(orderId: string, status: 'expired' | 'failed' | 'cancelled'): Promise<boolean>;
    forgetEvent(id: string): Promise<void>;
    /** กันรับ event ซ้ำ: insert สำเร็จ = ครั้งแรก */
    recordEvent(id: string, provider: string, type: string, paymentId: string | null): Promise<boolean>;
};
