type P<T> = {
    params: Promise<T>;
};
export declare const dynamic = "force-dynamic";
export declare const maxDuration = 60;
/** Vercel Cron เรียกด้วย Authorization: Bearer <CRON_SECRET> */
export declare function GET(request: Request, { params }: P<{
    job: string;
}>): Promise<Response>;
export {};
