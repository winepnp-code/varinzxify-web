import { type Actor } from '../../common/guards/actor.guard';
export declare const notificationService: {
    listMine(actor: Actor | null, limit?: number): Promise<{
        id: string;
        type: string;
        title: string;
        body: string | null;
        link: string | null;
        read_at: string | null;
        created_at: string;
    }[]>;
    unreadCount(actor: Actor | null): Promise<number>;
    markAllRead(actor: Actor | null): Promise<void>;
    broadcast(actor: Actor | null, userIds: string[], title: string, body?: string, link?: string): Promise<{
        sent: number;
    }>;
};
