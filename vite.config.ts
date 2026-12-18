import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["marca.png", "audita.webp", "icon-180.png"],
      manifest: {
        name: "Vaga Lumi",
        short_name: "Vaga Lumi",
        lang: "pt-BR",
        theme_color: "#421e7a",
        background_color: "#faf9fc",
        display: "standalone",
        start_url: "/",
        icons: [192, 512].map((size) => ({
          src: "/icon-" + size + ".png",
          sizes: size + "x" + size,
          type: "image/png",
        })),
      },
      workbox: {
        importScripts: ["/abrir.js"],
        globPatterns: ["**/*.{html,css,js,woff2,png,webp}"],
      },
    }),
  ],
});
