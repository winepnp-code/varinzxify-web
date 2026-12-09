"use client";

/** กรณี layout หลักพัง — ต้องมี html/body เอง */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
    return (
        <html lang="th">
            <body
                style={{
                    fontFamily: "Prompt, system-ui, sans-serif",
                    display: "grid",
                    placeItems: "center",
                    minHeight: "100dvh",
                    background: "#fffbfc",
                    color: "#3f2a37",
                }}
            >
                <div style={{ textAlign: "center" }}>
                    <p style={{ fontSize: 20 }}>ระบบขัดข้องชั่วคราว</p>
                    <button
                        type="button"
                        onClick={reset}
                        style={{
                            marginTop: 12,
                            padding: "10px 20px",
                            borderRadius: 999,
                            border: 0,
                            background: "#b83e78",
                            color: "#fff",
                        }}
                    >
                        ลองอีกครั้ง
                    </button>
                </div>
            </body>
        </html>
    );
}
