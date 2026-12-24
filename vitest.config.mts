import { defineConfig } from "vitest/config";

// The webview has its own jsdom setup and runs from webview/.
export default defineConfig({ test: { include: ["tests/unit/**/*.test.ts"] } });
