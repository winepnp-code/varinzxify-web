import { publicEnv } from "@/lib/env";

/** URL สาธารณะของรูปใน bucket product-images (สินค้า โลโก้ แบนเนอร์) */
export const publicImageUrl = (path: string | null | undefined) =>
    path ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${path}` : null;

/** URL รูปแบนเนอร์: ขึ้นต้นด้วย "/" = รูปที่มากับเว็บ (public/home-banners) ใช้ตรงๆ · นอกนั้นคือรูปที่อัปโหลดใน bucket
 *  ใช้ใน home/hero-carousel.tsx และ home/banner-artwork.tsx */
export const bannerImageUrl = (path: string | null | undefined) =>
    path?.startsWith("/") ? path : publicImageUrl(path);

/** URL รูปโปรไฟล์ลูกค้าใน bucket avatars (migration 20261230000000_profile_v2.sql) */
export const avatarUrl = (path: string | null | undefined) =>
    path ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${path}` : null;
