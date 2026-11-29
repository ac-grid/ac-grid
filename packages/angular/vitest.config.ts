import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: {
    decorator: {
      legacy: true,
    },
  },
  resolve: {
    alias: {
      loglevel: resolve(import.meta.dirname, "../core/test/loglevel-wrapper.js"),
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
