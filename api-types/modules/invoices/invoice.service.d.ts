import { type Actor } from '../../common/guards/actor.guard';
export declare const invoiceService: {
    resend(actor: Actor | null, id: string): Promise<{
        ok: boolean;
    }>;
    listMine: (actor: Actor | null) => Promise<import(".").TaxInvoice[]>;
};
