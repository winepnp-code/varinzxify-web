import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const supabaseUrl = URL.parse(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
const localSupabaseOrigin =
    supabaseUrl &&
    ["http:", "https:"].includes(supabaseUrl.protocol) &&
    supabaseUrl.pathname.replace(/\/$/, "") === "/local-supabase"
        ? supabaseUrl.origin
        : "";
const localApi = localSupabaseOrigin ? ` ${localSupabaseOrigin}` : isDev ? " http://localhost:3001" : "";

// Turnstile ใช้สคริปต์และ iframe จาก Cloudflare เฉพาะเมื่อเปิดใช้วิดเจ็ต
const turnstile = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ? " https://challenges.cloudflare.com" : "";
const csp = [
    "default-src 'self'",
    // youtube = กล่องเพลงประจำร้าน (components/music/use-youtube.ts โหลด iframe_api) · drive/googleusercontent = รูปปกแผ่นเสียง
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://cdn.omise.co https://www.youtube.com https://s.ytimg.com${turnstile}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://*.supabase.co https://*.omise.co https://lh3.googleusercontent.com https://i.ytimg.com https://drive.google.com https://*.googleusercontent.com https://stickershop.line-scdn.net https://shop.line-scdn.net https://profile.line-scdn.net https://melody-assets.line-scdn.net https://cdn.discordapp.com https://media.discordapp.net${localApi}`,
    // ไฟล์ตัวอย่างฟอนต์ร้านฟอนต์ (bucket สาธารณะ font-previews ← components/features/fonts/use-font-face.ts โหลดด้วย FontFace)
    `font-src 'self' https://*.supabase.co${localApi}`,
    // ไฟล์เสียงกล่องเพลง (แหล่ง file): แอดมินวางลิงก์ https ของที่ไหนก็ได้ (components/music/use-audio.ts)
    `media-src 'self' https:${localApi}`,
    `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.omise.co${localApi}`,
    `frame-src 'self' https://*.omise.co https://www.youtube-nocookie.com https://www.youtube.com${turnstile}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
].join("; ");

const config: NextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    // หน้าแรกของคนไม่ล็อกอินที่เก็บไว้ (app/(main)/guest) เก่าเกินเท่านี้ = ลูกค้าต้องรอสร้างใหม่ทั้งหน้า
    //   เดิม 5 นาที: ร้านไม่มีคนเปิดเกิน 5 นาที คนแรกจึงรอเซิร์ฟเวอร์ตื่นทั้งเว็บและ API หลายวินาที
    //   1 วัน: คนแรกเห็นหน้าที่เก็บไว้ทันที ระบบสร้างหน้าใหม่เบื้องหลังให้คนถัดไป · แอดมินบันทึกแล้วยังล้างทันที · ราคาตอนซื้อถาม API สดเสมอ
    expireTime: 86_400,
    // ปิดปุ่ม "N" ของ Next.js (ขึ้นเฉพาะตอน npm run dev) ที่ทับปุ่มลอยของร้าน · error ยังเด้งขึ้นจอตามปกติ
    devIndicators: false,
    images: {
        formats: ["image/avif", "image/webp"],
        minimumCacheTTL: 86_400,
        remotePatterns: [
            { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
            { protocol: "https", hostname: "api.omise.co" },
            ...(isDev
                ? [
                      {
                          protocol: "http" as const,
                          hostname: "localhost",
                          port: "3001",
                          pathname: "/local-supabase/storage/v1/object/public/**",
                      },
                  ]
                : []),
        ],
        dangerouslyAllowLocalIP: isDev,
    },
    async rewrites() {
        // API ร้านค้าเรียก /v1/* ตามเอกสาร → ส่งต่อไปที่ varinzxify-api
        const api = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(
            /\/+$/,
            "",
        );
        return [{ source: "/v1/:path*", destination: `${api}/api/v1/:path*` }];
    },
    async headers() {
        // หน้าข้อมูลส่วนตัว/การชำระเงิน: ห้ามแคชสาธารณะ (CDN/เบราว์เซอร์ที่ใช้ร่วมกัน)
        const privateNoStore = [{ key: "Cache-Control", value: "private, no-store, max-age=0" }];
        return [
            ...[
                "/account/:path*",
                "/admin/:path*",
                "/checkout",
                "/payment",
                "/topup/:path*",
                "/cart",
                "/orders",
                "/rewards/redeem",
                "/auth/:path*",
            ].map((source) => ({ source, headers: privateNoStore })),
            // เพลงในตัว (public/music) แทบไม่เปลี่ยน → ให้เบราว์เซอร์เก็บไว้ ไม่โหลดซ้ำทุกครั้งที่เปิดเว็บ
            {
                source: "/music/:path*",
                headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
            },
            // รูปของร้านใน public/ (ไอคอน แบนเนอร์ ตัวละครผู้ช่วย) เดิมเบราว์เซอร์ถามเซิร์ฟเวอร์ซ้ำทุกรูปทุกครั้งที่เปิดหน้า
            //   เก็บ 1 วัน แล้วเช็กของใหม่เบื้องหลัง · เปลี่ยนรูปชื่อเดิม = ลูกค้าเก่าเห็นรูปใหม่ภายใน 1-2 วัน หรือเปลี่ยนชื่อไฟล์ให้เห็นทันที
            ...["/shop-icons/:path*", "/home-banners/:path*", "/home-designs/:path*", "/assistant/chars/:path*", "/secretary-avatars/:path*", "/topup/:file(.+\\.(?:png|jpg|webp|avif|svg))"].map(
                (source) => ({
                    source,
                    headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
                }),
            ),
            {
                source: "/:path*",
                headers: [
                    { key: "Content-Security-Policy", value: csp },
                    { key: "X-Frame-Options", value: "DENY" },
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
                    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
                ],
            },
            {
                source: "/home-design-preview",
                headers: [
                    ...privateNoStore,
                    { key: "Content-Security-Policy", value: csp.replace("frame-ancestors 'none'", "frame-ancestors 'self'") },
                    { key: "X-Frame-Options", value: "SAMEORIGIN" },
                    { key: "Referrer-Policy", value: "no-referrer" },
                ],
            },
        ];
    },
};

export default config;
