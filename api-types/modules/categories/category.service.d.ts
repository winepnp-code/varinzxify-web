import { type Actor } from '../../common/guards/actor.guard';
export declare const categoryService: {
    list: () => Promise<import(".").CategoryWithCount[]>;
    upsert(actor: Actor | null, input: unknown, id?: string): Promise<{
        id: string;
    }>;
};
