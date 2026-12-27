import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const buildId = Date.now().toString();

function versionFile() {
  return {
    name: "version-file",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ buildId }),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), versionFile()],
  define: { __BUILD_ID__: JSON.stringify(buildId) },
  server: { host: "0.0.0.0" },
  build: { sourcemap: false },
});