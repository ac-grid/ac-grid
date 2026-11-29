import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      loglevel: resolve(__dirname, "../core/test/loglevel-wrapper.js"),
    },
  },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.{ts,tsx}"],
    testTimeout: 15000,
    server: {
      deps: {
        inline: [/@wsxjs/, /@ac-grid/],
      },
    },
  },
});
