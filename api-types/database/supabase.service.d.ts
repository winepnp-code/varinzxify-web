import { createAdminClient } from './supabase-admin';
type AdminClient = ReturnType<typeof createAdminClient>;
/** service-role client (ข้าม RLS) — ทุก service ต้องตรวจสิทธิ์เองก่อนเรียก */
export declare function db(): AdminClient;
export {};
