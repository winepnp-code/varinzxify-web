import { z } from 'zod';
declare const transaction: z.ZodObject<{
    referenceNo: z.ZodString;
    ffpReferenceNo: z.ZodString;
    paymentType: z.ZodString;
    amount: z.ZodUnion<readonly [z.ZodNumber, z.ZodString]>;
    status: z.ZodString;
    currencyCode: z.ZodOptional<z.ZodNullable<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>>>;
    resultCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    merchantDefined1: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    date: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    time: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare function feelFreePayAmount(value: number | string): number | null;
export declare function createFeelFreePayQr(args: {
    token: string;
    backgroundUrl: string;
    referenceNo: string;
    amountSatang: number;
    merchantReference?: string;
    sandbox?: boolean;
}): Promise<string>;
export declare function queryFeelFreePay(referenceNo: string, secretKey: string, queryUrl?: string): Promise<{
    referenceNo: string;
    ffpReferenceNo: string;
    paymentType: string;
    amount: string | number;
    status: string;
    currencyCode?: string | number | null | undefined;
    resultCode?: string | null | undefined;
    merchantDefined1?: string | null | undefined;
    date?: string | null | undefined;
    time?: string | null | undefined;
}[]>;
export declare function matchesFeelFreePay(txn: z.infer<typeof transaction>, referenceNo: string, amountSatang: number): boolean;
export {};
