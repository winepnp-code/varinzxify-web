import { type Actor } from '../../common/guards/actor.guard';
export declare const siteUpdateService: {
    list(actor: Actor | null, limit?: number): Promise<{
        items: {
            id: string;
            kind: 'restock' | 'important' | 'update';
            title: string;
            body: string;
            link: string | null;
            starts_at: string | null;
            ends_at: string | null;
            created_at: string;
            read_at: string | null;
        }[];
        unread_count: number;
    }>;
    markRead(actor: Actor | null, rawId: string): Promise<{
        id: string;
        read_at: string;
    }>;
    markAllRead(actor: Actor | null): Promise<{
        marked: number;
    }>;
};
export declare function scanRestockedVariants(): Promise<{
    created: number;
}>;
