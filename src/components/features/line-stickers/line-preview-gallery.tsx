"use client";

import { ImageOff, X, ZoomIn } from "lucide-react";
import { useRef, useState } from "react";

export function LinePreviewGallery({ images, theme, fallbackImages }: { images: string[]; theme: boolean; fallbackImages?: Record<string, string> }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [selected, setSelected] = useState(0);
    const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
    const markFailed = (image: string) => setFailed(previous => new Set([...previous, image]));
    const source = (image: string) => failed.has(image) ? fallbackImages?.[image] : image;
    const selectedImage = images[selected];
    const selectedSource = selectedImage && source(selectedImage);

    return (
        <>
            <div className={theme ? "grid grid-cols-2 gap-3 sm:grid-cols-4" : "grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-5"}>
                {images.map((image, index) => {
                    const aspect = theme ? "aspect-[9/16]" : "aspect-square";
                    const src = source(image);
                    if (!src || failed.has(src)) return (
                        <div key={image} className={`grid ${aspect} place-items-center rounded-xl border border-border bg-muted text-muted-foreground`}
                            role="img" aria-label={`โหลดตัวอย่าง ${index + 1} ไม่สำเร็จ`}>
                            <ImageOff className="size-5" aria-hidden="true" />
                        </div>
                    );
                    return (
                        <button key={image} type="button" className={`group relative ${aspect} overflow-hidden rounded-xl border border-border bg-muted transition hover:border-primary focus-visible:outline-2 focus-visible:outline-ring`}
                            aria-label={`ขยายตัวอย่าง ${index + 1}`} onClick={() => { setSelected(index); dialog.current?.showModal(); }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => markFailed(src)}
                                className={`size-full object-contain ${theme ? "" : "p-2"}`} />
                            <ZoomIn aria-hidden="true" className="absolute bottom-1 right-1 size-5 rounded-md bg-card/90 p-0.5 text-primary opacity-80 transition group-hover:opacity-100 group-focus-visible:opacity-100" />
                        </button>
                    );
                })}
            </div>
            <dialog ref={dialog} aria-label="รูปตัวอย่างสินค้า" className="m-auto max-h-[90dvh] w-fit max-w-[90vw] overflow-auto rounded-2xl border border-border bg-card p-3 text-card-foreground backdrop:bg-black/70">
                <form method="dialog" className="flex justify-end">
                    <button type="submit" aria-label="ปิดรูปตัวอย่าง" className="mb-2 rounded-lg p-2 hover:bg-muted"><X className="size-5" /></button>
                </form>
                {selectedImage && (
                    !selectedSource || failed.has(selectedSource) ? <p role="status" className="p-4 text-sm">โหลดภาพตัวอย่างไม่สำเร็จ</p> : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={selectedSource} alt={`ตัวอย่าง ${selected + 1}`} referrerPolicy="no-referrer" onError={() => markFailed(selectedSource)}
                            className="max-h-[76dvh] min-w-28 rounded-xl object-contain" />
                    )
                )}
            </dialog>
        </>
    );
}
