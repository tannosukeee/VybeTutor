import { cpSync, mkdirSync } from "node:fs";
import { build } from "esbuild";

await build({
  entryPoints: { extension: "src/extension.ts", pythonWorker: "src/python/worker.ts" },
  outdir: "dist",
  bundle: true,
  external: ["vscode"],
  format: "cjs",
  platform: "node",
  logLevel: "info",
});

// Python itself. It ships with the extension, so nothing is downloaded later.
mkdirSync("dist/pyodide", { recursive: true });
for (const file of ["pyodide.js", "pyodide.asm.mjs", "pyodide.asm.wasm", "pyodide-lock.json", "python_stdlib.zip"]) {
  cpSync(`node_modules/pyodide/${file}`, `dist/pyodide/${file}`);
}
