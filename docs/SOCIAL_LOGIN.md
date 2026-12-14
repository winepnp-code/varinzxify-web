# เปิดล็อกอิน Google, Discord และ Facebook ให้ร้าน Varinzxify

ใช้บัญชีเจ้าของร้านสร้างแอปของแต่ละเจ้า เปิดใช้ทีละเจ้าได้ คีย์ลับใส่ใน [Supabase Providers](https://supabase.com/dashboard/project/xkkxakjqjzvwodrdcyjc/auth/providers) เท่านั้น อย่าใส่ในโค้ด หน้าแอดมิน ตัวแปร `NEXT_PUBLIC_*` หรือแชต

## URL ที่ใช้

| ใส่ที่ไหน | URL |
| --- | --- |
| Callback หรือ Redirect URI ของทั้งสามแอป | `https://xkkxakjqjzvwodrdcyjc.supabase.co/auth/v1/callback` |
| Google Authorized JavaScript origins และ Supabase Site URL | `https://varinzxify.vizmi.xyz` |
| Supabase Redirect URLs สำหรับเว็บจริง | `https://varinzxify.vizmi.xyz/auth/callback` |
| นโยบายความเป็นส่วนตัว | [อ่านนโยบาย](https://varinzxify.vizmi.xyz/privacy) |
| ข้อกำหนดการใช้บริการ | [อ่านข้อกำหนด](https://varinzxify.vizmi.xyz/terms) |

ตรวจสอบ Site URL และ Redirect URLs ที่ [URL Configuration](https://supabase.com/dashboard/project/xkkxakjqjzvwodrdcyjc/auth/url-configuration) หากใช้หลายโดเมน ให้เพิ่ม URL กลับเข้าเว็บของแต่ละโดเมนที่ควบคุมอยู่แบบเจาะจง

## สร้างแอป

1. **[Google Auth Platform](https://console.cloud.google.com/auth/clients/create)** เลือกโปรเจกต์ของร้าน ตั้ง Branding, Audience และอีเมลติดต่อ ใช้ External สำหรับลูกค้าทั่วไป เลือกขอบเขตพื้นฐาน openid, email และ profile ตาม[คู่มือ Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) สร้าง OAuth client ประเภท Web application ใส่ origin และ Authorized redirect URIs ตามตาราง นำ Client ID และ Client Secret ไปเปิด Google ใน Supabase หากอยู่ในโหมด Testing ให้เพิ่มบัญชีทดสอบ และตรวจสถานะการเผยแพร่ก่อนเปิดให้ลูกค้าทั่วไป
2. **[Discord Developer Portal](https://discord.com/developers/applications)** กด New Application ตั้งชื่อร้าน เข้า OAuth2 แล้วกด Add Redirect ใส่ Callback และบันทึก ใช้ Client ID และ Client Secret ในหัวข้อ OAuth2 เปิด Discord ใน Supabase ไม่ต้องสร้างบอต [คู่มือ Discord](https://supabase.com/docs/guides/auth/social-sign-in/auth-discord)
3. **[Meta for Developers](https://developers.facebook.com/apps/)** กด Create App เลือกการเข้าสู่ระบบด้วย Facebook เพิ่มเว็บไซต์ร้านและตั้ง Valid OAuth Redirect URIs เป็น Callback ตามตาราง ตรวจสิทธิ์ `email` และ `public_profile` กรอกนโยบายความเป็นส่วนตัวและวิธีขอลบข้อมูลที่ร้านรองรับจริงตามที่ Meta ขอ นำ App ID กับ App Secret ไปเปิด Facebook ใน Supabase ทดสอบด้วยบัญชีที่มีสิทธิ์ในแอป และดำเนินการตรวจสอบหรือเผยแพร่ตามที่หน้าแดชบอร์ดระบุก่อนให้ลูกค้าทั่วไปใช้ [คู่มือ Facebook](https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook)

## ตรวจหลังเปิด

- ที่ [วิธีเข้าสู่ระบบของร้าน](https://varinzxify.vizmi.xyz/admin/settings/auth_providers) ตรวจว่าช่องทางที่ต้องการแสดงเปิดอยู่ และสถานะขึ้นว่าเปิดใน Supabase แล้ว หน้าเว็บเก็บผลตรวจไว้ประมาณหนึ่งนาที โหลดหน้าใหม่หลังตั้งค่าได้เลย
- ใช้บัญชีทดสอบของเจ้าของ เปิด [หน้าสมัคร](https://varinzxify.vizmi.xyz/register) ทดสอบยินยอมแล้วกลับมาที่บัญชี จดรหัสลูกค้า ออกจากระบบแล้วกลับเข้า [หน้าเข้าสู่ระบบ](https://varinzxify.vizmi.xyz/login) ด้วยบัญชีเดิม ต้องได้รหัสลูกค้าเดิม ตรวจการยกเลิก การยืนยันสองขั้นตอนถ้าเปิดไว้ และการออกจากระบบด้วย
- การปิดสวิตช์ในร้านควบคุมการแสดงปุ่ม หากต้องการระงับการเข้าสู่ระบบผ่านผู้ให้บริการนั้น ให้ปิดใน Supabase ด้วย
- Supabase Auth จัดการบัญชีและตัวตนผู้ให้บริการ ฐานข้อมูลสร้างโปรไฟล์และบทบาทลูกค้าตามรหัสผู้ใช้ การตรวจสิทธิ์โปรไฟล์ทำที่ API และฐานข้อมูล เว็บไม่ต้องใช้โทเค็นที่ออกโดย Google, Discord หรือ Facebook หลังแลกเซสชันแล้ว
