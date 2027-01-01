// แคตตาล็อกที่ทุกคนเห็นเหมือนกัน (controller ฝั่ง API ไม่อ่านผู้ใช้ และตั้ง PUBLIC_CACHE ไว้)
// ไม่แนบ token: CDN ข้ามแคชทุกคำขอที่มี Authorization คนที่ล็อกอินจึงรอฐานข้อมูลใหม่ทุกครั้ง (หน้าแรก ~0.6 วิ แทน ~0.1)
// ห้ามใส่เส้นที่ตอบตามผู้ใช้ เช่น /products/:id/agent-prices, /game-topup/games, /premium/*
const PUBLIC_CATALOG =
    /^\/(storefront\/(home|activity|stats)|categories|reviews|products(\/[^/]+)?|fonts\/(home|items\/[^/]+))$/;
export const isPublicCatalog = (method: string, path: string) => method === "GET" && PUBLIC_CATALOG.test(path);
