import { defineConfig } from "vite";

// Only the client needs a build; Node runs server.ts as it is. The server page links these fixed names.
export default defineConfig({
  build: {
    rollupOptions: {
      input: "src/client.ts",
      output: { entryFileNames: "client.js", assetFileNames: "[name][extname]" },
    },
    cssCodeSplit: false,
  },
});
