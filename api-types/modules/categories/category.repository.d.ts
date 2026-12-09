import type { CategoryWithCount } from './types/category.type';
export declare const categoryRepository: {
    listActive(): Promise<CategoryWithCount[]>;
    upsert(input: Record<string, unknown>, id?: string): Promise<{
        id: string;
    }>;
};
