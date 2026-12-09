export declare const dynamic = "force-dynamic";
type P = {
    params: Promise<{
        path: string[];
    }>;
};
declare const handle: (request: Request, { params }: P) => Promise<Response>;
export declare const GET: typeof handle;
export declare const POST: typeof handle;
export declare const PUT: typeof handle;
export declare const PATCH: typeof handle;
export declare const DELETE: typeof handle;
export {};
