"use client";

import type { MouseEvent, ReactNode } from "react";

function keepPreviewOpen(event: MouseEvent<HTMLDivElement>) {
    const target = event.target;
    const link = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link) return;
    const current = window.location;
    const url = new URL(link.href, current.href);
    if (
        url.origin !== current.origin ||
        url.pathname !== current.pathname ||
        url.search !== current.search ||
        !url.hash
    ) {
        event.preventDefault();
    }
}

export default function PreviewSurface({ children }: { children: ReactNode }) {
    return (
        <div onClickCapture={keepPreviewOpen} onAuxClickCapture={keepPreviewOpen}>
            {children}
        </div>
    );
}
