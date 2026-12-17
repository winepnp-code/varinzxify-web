"use client";

import { ChevronDown, LayoutGrid, PanelLeft } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import styles from "./store-showcase.module.css";

const preferenceKey = "vzx-showcase-sidebar-collapsed";

export default function ShowcaseSidebar({ children, bar, palette }: {
    children: ReactNode;
    bar: ReactNode;
    palette: CSSProperties;
}) {
    const [collapsed, setCollapsed] = useState(false);
    const [header, setHeader] = useState<HTMLElement | null>(null);
    const id = useId();

    useEffect(() => {
        setHeader(document.getElementById("store-header-menu"));
        try {
            setCollapsed(window.localStorage.getItem(preferenceKey) === "1");
        } catch {
            // ยังพับได้ในหน้านี้แม้เบราว์เซอร์ปิดการจัดเก็บข้อมูล
        }
    }, []);

    function toggle() {
        setCollapsed(!collapsed);
        try {
            window.localStorage.setItem(preferenceKey, collapsed ? "0" : "1");
        } catch {
            // ใช้สถานะของหน้านี้ต่อ
        }
    }

    const label = collapsed ? "เปิดเมนูด้านข้าง" : "พับเมนู";
    const control = (
        <button
            type="button"
            className={styles.toggle}
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-controls={id}
            aria-label={label}
            title={label}
        >
            <PanelLeft aria-hidden="true" />
            {collapsed && <span>เมนู</span>}
        </button>
    );
    // ย้ายแถบเข้าไปอยู่ในหัวเว็บเดียวกับโลโก้ ก่อนประกาศและแถบกิจกรรม
    const pinned = collapsed && header;
    return (
        <aside className={styles.rail} data-collapsed={collapsed} data-pinned={Boolean(pinned)}>
            {pinned && createPortal(
                <div className={styles.pinned} style={palette}>
                    <div className="container-page">{control}{bar}</div>
                </div>,
                pinned,
            )}
            <div className={styles.desktop}>
                {!pinned && control}
                <div id={id} hidden={collapsed}>{children}</div>
                {collapsed && !pinned && bar}
            </div>
            <details className={styles.mobile}>
                <summary><LayoutGrid />เมนูหมวด<ChevronDown className="ml-auto" /></summary>
                {children}
            </details>
        </aside>
    );
}
