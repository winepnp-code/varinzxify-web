/** Supabase จำลองสำหรับหน้าเว็บ (auth + storage) — ปิดเองเมื่อตั้งค่า Supabase จริง */
export declare const runtime = "nodejs";
export declare const dynamic = "force-dynamic";
declare function handle(request: Request): Promise<Response>;
export declare const GET: typeof handle;
export declare const POST: typeof handle;
export declare const PUT: typeof handle;
export declare const PATCH: typeof handle;
export declare const DELETE: typeof handle;
export declare const HEAD: typeof handle;
export declare function OPTIONS(request: Request): Response;
export {};
