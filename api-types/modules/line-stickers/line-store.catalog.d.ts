import { z } from 'zod';
import type { PublicLineSticker } from './nethinat.catalog';
export type LineStickerPreview = Omit<PublicLineSticker, 'coins'> & {
    coins: number | null;
    gift_available?: boolean;
};
type LineStickerDetail = LineStickerPreview & {
    gift_available: boolean;
    images: string[];
    fallback_images: Record<string, string>;
};
export declare function browseLineStore(page: number, groupFilter?: 'bestseller' | 'new'): Promise<{
    products: LineStickerPreview[];
    hasMore: boolean;
}>;
export declare function lookupLineStore(code: string, fresh?: boolean): Promise<LineStickerDetail | null>;
export declare function getLineStickerImages(code: string): Promise<{
    images: string[];
    fallback_images: Record<string, string>;
}>;
export declare function searchLineStore(query: string, page: number): Promise<{
    products: LineStickerPreview[];
    hasMore: boolean;
}>;
export declare const linePreviewKind: z.ZodEnum<{
    emoji: "emoji";
    theme: "theme";
}>;
type LinePreviewKind = z.infer<typeof linePreviewKind>;
type PreviewCard = {
    id: string;
    name: string;
    image_url: string | null;
    author: string | null;
    chart?: {
        kind: 'official' | 'creators';
        rank: number | null;
    };
};
type PreviewDetail = PreviewCard & {
    description: string;
    images: string[];
};
export declare function getLinePreviews(kind: LinePreviewKind, page: number, query: string, item?: string): Promise<{
    page: number;
    has_more: boolean;
    catalog_available: boolean;
    products: PreviewCard[];
    selected: PreviewDetail | null;
}>;
export {};
