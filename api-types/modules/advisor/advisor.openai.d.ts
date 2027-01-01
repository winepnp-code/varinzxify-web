import { z } from 'zod';
export declare const openaiReady: () => boolean;
export declare const openaiModel: () => string;
declare const replySchema: z.ZodObject<{
    answer: z.ZodString;
    actions: z.ZodArray<z.ZodObject<{
        no: z.ZodNumber;
        text: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AdvisorReply = z.infer<typeof replySchema>;
export declare function askOpenAi(instructions: string, input: string): Promise<AdvisorReply>;
export {};
