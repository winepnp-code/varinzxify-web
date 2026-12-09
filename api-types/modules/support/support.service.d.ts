import { type Actor } from '../../common/guards/actor.guard';
export declare const supportService: {
    /** แจ้งปัญหา / แจ้งเคลมตามเงื่อนไขรับประกัน */
    create(actor: Actor | null, input: unknown): Promise<{
        id: string;
        ticket_no: string;
    }>;
    listMine(actor: Actor | null): Promise<{
        claim: {
            status: any;
        }[];
        created_at: any;
        id: any;
        status: any;
        subject: any;
        ticket_no: any;
        updated_at: any;
    }[]>;
    reply(actor: Actor | null, ticketId: string, body: string): Promise<{
        ok: boolean;
    }>;
    updateClaim(actor: Actor | null, claimId: string, status: 'reviewing' | 'approved' | 'replaced' | 'refunded' | 'rejected', note?: string): Promise<{
        ok: boolean;
    }>;
};
