import { z } from 'zod';
import { type Actor } from '../../common/guards/actor.guard';
export declare const salesPeriod: z.ZodEnum<{
    month: "month";
    today: "today";
    week: "week";
    yesterday: "yesterday";
}>;
type Period = z.infer<typeof salesPeriod>;
type Request = {
    sales?: Period;
    orders?: boolean;
    stock?: boolean;
    orderNo?: string;
};
export declare function storeRequest(message: string): Request | null;
export declare const reportInstruction = " \u0E2B\u0E32\u0E01\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E14\u0E39\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E08\u0E23\u0E34\u0E07 \u0E43\u0E2B\u0E49\u0E15\u0E2D\u0E1A\u0E40\u0E1E\u0E35\u0E22\u0E07\u0E23\u0E2B\u0E31\u0E2A\u0E40\u0E14\u0E35\u0E22\u0E27\u0E15\u0E32\u0E21\u0E07\u0E32\u0E19 REPORT:today (\u0E22\u0E2D\u0E14\u0E02\u0E32\u0E22\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49), REPORT:yesterday (\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E27\u0E32\u0E19), REPORT:week (\u0E22\u0E49\u0E2D\u0E19\u0E2B\u0E25\u0E31\u0E07 7 \u0E27\u0E31\u0E19), REPORT:month (\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E19\u0E35\u0E49), REPORT:orders (\u0E07\u0E32\u0E19\u0E2A\u0E48\u0E07\u0E21\u0E2D\u0E1A), REPORT:stock (\u0E40\u0E0A\u0E47\u0E01\u0E02\u0E2D\u0E07), REPORT:all (\u0E2A\u0E23\u0E38\u0E1B\u0E23\u0E49\u0E32\u0E19) \u0E2B\u0E49\u0E32\u0E21\u0E2A\u0E21\u0E21\u0E15\u0E34\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02\u0E2B\u0E23\u0E37\u0E2D\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E23\u0E49\u0E32\u0E19\u0E40\u0E2D\u0E07";
export declare function modelRequest(answer: string): Request | null;
export declare function salesSummary(actor: Actor, period: Period, now?: number): Promise<{
    from: string;
    to: string;
    sales: number;
    profit: number | null;
    orders: number;
}>;
export declare function storeReply(actor: Actor, request: Request): Promise<{
    mode: 'work';
    answer: string;
    sources: string[];
    links: ("orders" | "stock")[];
    financial: "month" | "today" | "week" | "yesterday" | undefined;
}>;
export {};
