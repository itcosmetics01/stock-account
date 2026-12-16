/**
 * Copies the barcode decoder's WebAssembly file into public/zxing/, so the scanner loads it from
 * this app instead of a CDN (it then works offline and the service worker can cache it). Runs
 * before `dev` and `build`. The copy is git-ignored: it always comes from the installed package.
 *
 * The file is resolved through barcode-detector, so it is exactly the zxing-wasm version that
 * barcode-detector's JavaScript expects.
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const requireFromApp = createRequire(import.meta.url);
const requireFromBarcodeDetector = createRequire(requireFromApp.resolve("barcode-detector"));
const source = requireFromBarcodeDetector.resolve("zxing-wasm/reader/zxing_reader.wasm");

const targetDirectory = path.join(import.meta.dirname, "../public/zxing");
mkdirSync(targetDirectory, { recursive: true });
copyFileSync(source, path.join(targetDirectory, path.basename(source)));
console.log(`Copied ${path.basename(source)} to public/zxing/`);
