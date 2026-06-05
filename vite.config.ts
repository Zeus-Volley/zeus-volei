import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Zeus App",
        short_name: "Zeus",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "../public/logo-zeus.png",
            sizes: "192x192",
            type: "image/png"
          }]}}), react()],
});

