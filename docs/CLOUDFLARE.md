# Cloudflare สำหรับ varinzxify.vizmi.xyz

เปิด Turnstile แยกจากการย้าย DNS ได้ หน้าร้านและ API ยังคงทำงานบน Vercel

## เปิด Turnstile

1. สร้างวิดเจ็ตแบบ Managed ใน [Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) อนุญาตเฉพาะ `varinzxify.vizmi.xyz` ใช้วิดเจ็ตแยกสำหรับสภาพแวดล้อมอื่น
2. ตั้งค่า Production บน Vercel ตามตาราง สร้าง deployment ใหม่ของเว็บและ API แยกกัน เปิดเว็บที่มีวิดเจ็ตก่อนบังคับตรวจที่ API และ Supabase เพื่อลดโอกาสที่ผู้ใช้จะส่งฟอร์มโดยไม่มี token

| โปรเจกต์ | ตัวแปร | ค่า |
| --- | --- | --- |
| varinzxify-web | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Site key จากวิดเจ็ต ค่านี้ฝังตอน build |
| varinzxify-api | `TURNSTILE_SECRET_KEY` | Secret key ของวิดเจ็ต เก็บเป็นความลับ |
| varinzxify-api | `SITE_URL` | `https://varinzxify.vizmi.xyz` ใช้ตรวจ hostname |

3. ตรวจว่าหน้า `/login`, `/register` และ `/forgot-password` โหลดวิดเจ็ตสำเร็จ จากนั้นไปที่ [Supabase Auth](https://supabase.com/docs/guides/auth/auth-captcha) ของโปรเจกต์เดียวกับเว็บจริง เปิด Bot and Abuse Protection → Enable CAPTCHA protection เลือก Turnstile แล้วกรอก Secret key เดียวกัน ขั้นตอนนี้จำเป็นสำหรับคำขอที่ส่งตรงไป Supabase
4. ทดสอบอีเมล ชื่อผู้ใช้ สมัครสมาชิก และขอลิงก์รีเซ็ตรหัสผ่านด้วยบัญชีทดสอบ ตรวจว่าการลองซ้ำขอ token ใหม่และการยืนยัน 2FA ยังทำงานตามเดิม การเข้าสู่ระบบด้วยชื่อผู้ใช้ต้องมี Redis ที่ใช้งานได้ตามกฎจำกัดคำขอของ API

อีเมล สมัคร และขอลิงก์รีเซ็ตส่ง `captchaToken` ให้ Supabase Auth ตรวจ ส่วนชื่อผู้ใช้ส่งผ่าน Server Action ไป `POST /api/v1/auth/login-username` API ตรวจ [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) พร้อม hostname และ action `login` ก่อนค้นหาบัญชี เพราะขั้นตอนตรวจรหัสผ่านเส้นทางนี้ใช้ service role ห้ามตรวจ token เดียวกันซ้ำ

หากต้องย้อนกลับ ให้ปิด CAPTCHA ใน Supabase และคืน deployment ของ API ที่ยังไม่บังคับตรวจ ก่อนคืน deployment ของเว็บ ห้ามนำ Secret key หรือ Cloudflare API Token ไปใส่ในตัวแปร `NEXT_PUBLIC_*` หรือ Git

## เปิด Proxy เฉพาะหน้าร้าน

1. ก่อนย้าย ให้ส่งออก DNS ทุกระเบียนจากผู้ให้บริการเดิม รวมโดเมนย่อย อีเมล และระเบียนยืนยันสิทธิ์ แล้วเทียบกับ Cloudflare ทีละรายการ การสแกนอัตโนมัติอาจไม่ครบ แผน Free และ Pro ต้อง[ย้าย nameservers ของ vizmi.xyz ทั้งโดเมน](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/) ถ้าจะเก็บผู้ให้บริการเดิมไว้ ต้องใช้ [CNAME setup](https://developers.cloudflare.com/dns/zone-setups/partial-setup/setup/) บนแผนที่รองรับ
2. สำหรับการย้ายทั้งโดเมน ให้คงค่าและสถานะ DNS only ของบริการอื่น ยืนยัน CNAME ของ `varinzxify` กับหน้า Domains ของโปรเจกต์ varinzxify-web ค่าที่ตรวจพบก่อนย้ายคือ `7ad37e0c2c816437.vercel-dns-017.com` หากปลายทางต่างออกไปให้ตรวจสอบก่อนเปลี่ยน
3. ตรวจ DNSSEC ที่ผู้จดทะเบียน ถ้ามี DS เดิมให้ปิด DNSSEC และรอให้ DS หายก่อนเปลี่ยน nameservers ใช้คู่ที่ Cloudflare ออกให้โซนนี้เท่านั้น รอให้สถานะ Active และใบรับรองครอบคลุมชื่อหน้าร้าน แล้วเปิด Proxied เฉพาะ CNAME ของหน้าร้าน ใช้ SSL/TLS แบบ [Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) และตั้ง DNSSEC ใหม่ตามความเหมาะสม
4. หลีกเลี่ยง Cache Everything ให้เคารพ `private, no-store` บนหน้าบัญชี แอดมิน ตะกร้า การจ่ายเงิน และ API ไม่แคช `/.well-known/vercel/*` และไม่บังคับ redirect หรือ challenge ที่ `/.well-known/acme-challenge/*` ตาม[ข้อกำหนดของ Vercel](https://vercel.com/docs/security/reverse-proxy)
5. ตรวจด้วย `curl.exe -sSI https://varinzxify.vizmi.xyz/` ต้องได้ HTTP 200 และมี `cf-ray` ตรวจหน้าเข้าสู่ระบบและชำระเงินอีกครั้ง หาก Proxy มีปัญหา ให้เปลี่ยนเฉพาะ CNAME นี้กลับเป็น DNS only โดยคงปลายทาง Vercel เดิม

## ทดสอบในเครื่อง

ใน PowerShell ที่โฟลเดอร์รวม รัน `npm.cmd run test --workspace varinzxify-api` เพื่อทดสอบ Siteverify จำลอง จากนั้นทดสอบเบราว์เซอร์ด้วยฐานข้อมูลและวิดเจ็ตจำลอง

```powershell
$env:VARINZXIFY_TEST_TURNSTILE = "1"
try {
    npm.cmd run e2e:flow --workspace varinzxify-client
} finally {
    Remove-Item Env:VARINZXIFY_TEST_TURNSTILE
}
```

เมื่อไม่ตั้ง Site key จะไม่มีสคริปต์หรือวิดเจ็ตในฟอร์ม เมื่อไม่ตั้ง Secret key ฝั่ง API จะไม่ตรวจชื่อผู้ใช้ด้วย Turnstile การทดสอบจำลองสร้าง build ที่ใช้ในเครื่องเท่านั้น ให้ build ใหม่ด้วยค่าของระบบจริงก่อนเผยแพร่
