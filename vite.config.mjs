import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

// Project pages are served from /kanban-lite/ on GitHub Pages.
export default defineConfig({
  base: "/kanban-lite/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "@store", replacement: path.resolve(rootDir, "store.js") },
      { find: "@", replacement: path.resolve(rootDir, "src") },
    ],
  },
});
