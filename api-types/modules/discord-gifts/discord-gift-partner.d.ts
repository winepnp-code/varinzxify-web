export declare class PartnerError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(status: number, code: string);
}
export declare function partner(path: string, body?: object, apiKey?: string): Promise<unknown>;
/** เครดิตตัวแทน + บอทส่งของออนไลน์ไหม */
export declare function partnerBalance(apiKey?: string): Promise<{
    balance: number;
    workerOnline: boolean;
}>;
