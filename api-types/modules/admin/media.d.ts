import { type Actor } from '../../common/guards/actor.guard';
type Media = {
    path: string;
    label: string;
    folder: string;
    bytes: number;
    sha256: string;
};
export declare const mediaService: {
    list(actor: Actor | null, params: Record<string, unknown>): Promise<{
        items: Media[];
        meta: {
            page: number;
            pageSize: number;
            total: number;
            totalPages: number;
        };
        remaining: number | null;
    }>;
    save(actor: Actor | null, input: unknown): Promise<Media>;
    organize(actor: Actor | null, input: unknown): Promise<Media>;
};
export {};
