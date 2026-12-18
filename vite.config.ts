import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
  const siteUrl = process.env.VITE_SITE_URL ?? "https://this-is-nb.github.io/";

  return {
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    base:
      process.env.VITE_BASE_PATH ??
      (mode === "root" ? "/" : "/Portfolio/"),
    plugins: [
      react(),
      {
        name: "replace-site-url",
        transformIndexHtml(html) {
          return html.replace(/__SITE_URL__/g, siteUrl);
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("/node_modules/three/")) return "three";
            if (id.includes("/node_modules/@react-three/fiber/")) {
              return "react-three-fiber";
            }
            if (id.includes("/node_modules/@react-three/drei/")) {
              return "react-three-drei";
            }
          }
        }
      },
    },
  };
});
