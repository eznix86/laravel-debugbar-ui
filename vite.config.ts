import preact from "@preact/preset-vite";
import { defineConfig, lazyPlugins } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

export default defineConfig({
  fmt: { ignorePatterns: ["fixtures/**"] },
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["./*", "../*"],
              message:
                "Use ~/ for files in src, and ~<name>/ (for example ~fixtures/, ~tests/) for other folders.",
            },
          ],
        },
      ],
    },
    options: { typeAware: true, typeCheck: true },
  },
  resolve: { tsconfigPaths: true },
  server: { port: 5199, strictPort: true },
  build: {
    cssCodeSplit: false,
    sourcemap: false,
    minify: true,
    copyPublicDir: false,
    rollupOptions: {
      input: "src/main.ts",
      output: {
        format: "iife",
        entryFileNames: "debugbar.js",
        assetFileNames: "debugbar[extname]",
      },
    },
  },
  test: {
    maxWorkers: 3,
    projects: [
      {
        extends: true,
        test: {
          name: "logic",
          environment: "node",
          include: ["tests/logic/**/*.test.ts", "src/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "browser",
          include: ["tests/browser/**/*.test.ts", "src/**/*.test.tsx"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ launchOptions: { channel: "chrome" } }),
            instances: [{ browser: "chromium", viewport: { width: 1800, height: 900 } }],
          },
        },
      },
    ],
  },
  plugins: lazyPlugins(() => [preact()]),
});
