import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import layoutEditorPlugin from "./vite-plugins/layout-editor-plugin.js";
import mediaManagerPlugin from "./vite-plugins/media-manager-plugin.js";

export default defineConfig({
  base: "/itsamuro/",
  plugins: [
    react(),
    layoutEditorPlugin(),
    mediaManagerPlugin(),
  ],
});