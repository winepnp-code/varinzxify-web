export const metadata = { title: "ออฟไลน์" };

export default function OfflinePage() {
    return (
        <main id="main" className="grid min-h-dvh place-items-center px-4 text-center">
            <div>
                <h1 className="text-2xl">ไม่มีการเชื่อมต่ออินเทอร์เน็ต</h1>
                <p className="mt-2 text-muted-foreground">ตรวจสอบสัญญาณแล้วลองใหม่อีกครั้ง</p>
            </div>
        </main>
    );
}
