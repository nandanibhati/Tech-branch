import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tech Branch",
    short_name: "Tech Branch",
    description: "Phone refurbishment stock, repair, and sales management",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f8fb",
    theme_color: "#6b9260",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
