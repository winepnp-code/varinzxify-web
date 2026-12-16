import { z } from 'zod';
export declare const helpBlock: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"text">;
    text: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    type: z.ZodLiteral<"step">;
    text: z.ZodString;
    href: z.ZodOptional<z.ZodString>;
    target: z.ZodOptional<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    type: z.ZodLiteral<"tip">;
    text: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    type: z.ZodLiteral<"warning">;
    text: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    type: z.ZodLiteral<"info">;
    text: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    type: z.ZodLiteral<"faq">;
    q: z.ZodString;
    a: z.ZodString;
}, z.core.$strip>], "type">;
export type HelpBlock = z.infer<typeof helpBlock>;
export declare const helpAudience: z.ZodEnum<{
    admin: "admin";
    customer: "customer";
}>;
export type HelpAudience = z.infer<typeof helpAudience>;
/** หัวข้อ (ชิปกรองในหน้าคู่มือ) · ชื่อไทยอยู่ที่ varinzxify-client/src/content/guides/topics.ts */
export declare const HELP_TOPICS: {
    readonly admin: readonly ["start", "sales", "products", "channels", "customers", "storefront", "system", "integrations"];
    readonly customer: readonly ["buy", "topup", "claim", "account"];
};
export declare const helpArticleInput: z.ZodObject<{
    slug: z.ZodString;
    audience: z.ZodEnum<{
        admin: "admin";
        customer: "customer";
    }>;
    topic: z.ZodString;
    title: z.ZodString;
    summary: z.ZodDefault<z.ZodString>;
    keywords: z.ZodDefault<z.ZodArray<z.ZodString>>;
    blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        type: z.ZodLiteral<"text">;
        text: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"step">;
        text: z.ZodString;
        href: z.ZodOptional<z.ZodString>;
        target: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"tip">;
        text: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"warning">;
        text: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"info">;
        text: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"faq">;
        q: z.ZodString;
        a: z.ZodString;
    }, z.core.$strip>], "type">>;
    status: z.ZodDefault<z.ZodEnum<{
        draft: "draft";
        published: "published";
    }>>;
    sort: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>;
export type HelpArticleInput = z.infer<typeof helpArticleInput>;
