import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    conditions: ["browser"],
    alias: {
      loglevel: resolve(__dirname, "../core/test/loglevel-wrapper.js"),
    },
  },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.ts"],
    testTimeout: 15000,
    server: {
      deps: {
        inline: [/@wsxjs/, /@ac-grid/],
      },
    },
  },
});
