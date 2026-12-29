import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "varinzxify — แอปพรีเมียม & เติมเกม",
        short_name: "varinzxify",
        description: "แอปพรีเมียมครบ จบในร้านเดียว",
        start_url: "/",
        display: "standalone",
        background_color: "#fffbfc",
        theme_color: "#fffbfc",
        lang: "th",
        icons: [
            { src: "/icon-fox-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icon-fox-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icon-fox-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
