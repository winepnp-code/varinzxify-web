// หน้าเดียวกับ app/(main)/products/[slug]/page.tsx ชุดผู้เยี่ยมชมที่เก็บไว้ใกล้ลูกค้า → lib/guest-page.ts
export { default, generateMetadata } from "../../../../products/[slug]/page";

// คุกกี้และ header ว่างเสมอ (ห้ามเอาออก: เป็นตัวกันข้อมูลลูกค้าหลุดข้ามคน)
export const dynamic = "force-static";
export const revalidate = 60;
// ไม่สร้างตอน build (ตอนนั้นอาจติดต่อ API ไม่ได้) → สร้างเมื่อมีคนเปิดครั้งแรก
export const generateStaticParams = () => [];
