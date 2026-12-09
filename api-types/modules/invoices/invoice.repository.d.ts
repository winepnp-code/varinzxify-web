import type { TaxInvoice } from './types/invoice.type';
export declare const invoiceRepository: {
    issue(userId: string, input: {
        order_id: string;
        buyer_name: string;
        buyer_tax_id: string;
        buyer_branch: string;
        buyer_address: string;
        email: string;
    }): Promise<string>;
    byId(id: string): Promise<TaxInvoice & {
        user_id?: string;
    }>;
    listForUser(userId: string): Promise<TaxInvoice[]>;
    markEmailed(id: string): Promise<void>;
};
