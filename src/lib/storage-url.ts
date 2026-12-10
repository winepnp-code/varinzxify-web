import { publicEnv } from "@/lib/env";

/** URL สาธารณะของรูปใน bucket product-images (สินค้า โลโก้ แบนเนอร์) */
export const publicImageUrl = (path: string | null | undefined) =>
    path ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${path}` : null;

/** URL รูปโปรไฟล์ลูกค้าใน bucket avatars (migration 20261230000000_profile_v2.sql) */
export const avatarUrl = (path: string | null | undefined) =>
    path ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${path}` : null;
