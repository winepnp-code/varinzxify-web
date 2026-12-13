export declare function lineStickerCode(value: string): string | undefined;
type Group = 'bestseller' | 'new' | 'animated' | 'sound';
export type PublicLineSticker = {
    product_code: string;
    name: string;
    coins: number;
    image_url: string | null;
    author: string | null;
    groups: Group[];
    animation_url?: string | null;
};
export declare function browseNethinatStickers(query: string): Promise<PublicLineSticker[]>;
export type ExtraLineKind = 'emoji' | 'melody';
export declare function extraLineId(kind: ExtraLineKind, value: string): string | undefined;
export declare function browseNethinatExtra(kind: ExtraLineKind, query: string): Promise<{
    id: string;
    name: string;
    author: string | null;
    coins: number | null;
    image_url: string | null;
    preview_url: string | null;
}[]>;
export declare function lookupNethinatExtra(code: string): Promise<{
    id: string;
    author: string | null;
    image_url: string | null;
    preview_url: string | null;
    name: string;
    coins: number;
}>;
export declare function lookupNethinatSticker(code: string): Promise<PublicLineSticker>;
export declare function browseNethinatThemes(query?: string): Promise<Map<string, number>>;
export declare function lookupNethinatTheme(code: string): Promise<{
    name: string;
    coins: number;
    image_url: string | null;
}>;
export {};
