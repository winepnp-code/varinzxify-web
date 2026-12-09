import type { PGlite } from '@electric-sql/pglite';
export interface StorageReply {
    status: number;
    body?: unknown;
    file?: {
        bytes: Uint8Array;
        contentType: string;
    };
}
/** path = part after /storage/v1/ ; trusted = called in-process by the API (service role) */
export declare function handleStorage(db: PGlite, request: Request, path: string, trusted: boolean): Promise<StorageReply>;
