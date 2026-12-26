import * as path from "path";
import { parentPort, workerData } from "worker_threads";
import { GUARD } from "./guard";

// Node has this at run time, but its types come only with the browser library.
declare const WebAssembly: {
  Memory: { prototype: { buffer: ArrayBuffer; grow(pages: number): number } };
};

const MAX_MEMORY_BYTES = 256 * 1024 * 1024;

// A refused growth reaches Python as an ordinary MemoryError.
const grow = WebAssembly.Memory.prototype.grow;
WebAssembly.Memory.prototype.grow = function (pages: number) {
  if (this.buffer.byteLength + pages * 65_536 > MAX_MEMORY_BYTES) {
    throw new RangeError("Python used too much memory");
  }
  return grow.call(this, pages);
};

async function main(): Promise<void> {
  const { code, hashSeed } = workerData as { code: string; hashSeed: string };
  const folder = path.join(__dirname, "pyodide");
  // Loaded by path at run time, so the bundler leaves it alone.
  const { loadPyodide } = module.require(path.join(folder, "pyodide.js"));
  const python = await loadPyodide({
    indexURL: folder + path.sep,
    jsglobals: {},
    env: { HOME: "/home/pyodide", PYTHONHASHSEED: hashSeed },
  });
  python.runPython(GUARD);
  parentPort?.postMessage("ready");
  const reply = python.globals.get("run")(code);
  parentPort?.postMessage(reply.toJs());
}

void main();
