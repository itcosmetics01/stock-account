/**
 * The barcode decoder: the browser's own `BarcodeDetector` when it reads every format we need
 * (Chrome on Android), otherwise the `barcode-detector` polyfill (ZXing compiled to WebAssembly,
 * iPhone and most desktops).
 */
import type { BarcodeFormat } from "barcode-detector/ponyfill";

/** Retail codes (EAN, UPC), shipping labels (Code 128, Code 39, ITF) and QR codes. */
export const SCAN_FORMATS: BarcodeFormat[] = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
  "itf",
  "qr_code",
];

/**
 * The polyfill's `.wasm` is served by this app (scripts/copyScannerWasm.ts puts it in
 * public/zxing/), not by a CDN: the scanner then works offline and the service worker can cache it.
 */
const WASM_DIRECTORY = "/zxing/";

/** What the scanner uses of a detector. The native class and the polyfill both match it. */
export interface IBarcodeDetector {
  detect(image: ImageData): Promise<{ rawValue: string }[]>;
}

interface INativeBarcodeDetectorClass {
  new (options: { formats: string[] }): IBarcodeDetector;
  getSupportedFormats(): Promise<string[]>;
}

const createNativeDetector = async (): Promise<IBarcodeDetector | null> => {
  const NativeBarcodeDetector = (globalThis as { BarcodeDetector?: INativeBarcodeDetectorClass })
    .BarcodeDetector;
  if (!NativeBarcodeDetector) return null;
  try {
    const supported = await NativeBarcodeDetector.getSupportedFormats();
    const readsEveryFormat = SCAN_FORMATS.every((format) => supported.includes(format));
    return readsEveryFormat ? new NativeBarcodeDetector({ formats: SCAN_FORMATS }) : null;
  } catch {
    return null;
  }
};

const createPolyfillDetector = async (): Promise<IBarcodeDetector> => {
  // Loaded only when needed, so phones with a native detector never download it.
  const { BarcodeDetector, prepareZXingModule, ZXING_WASM_VERSION } =
    await import("barcode-detector/ponyfill");
  // Downloads and compiles the .wasm now, so a broken download fails here rather than mid-scan.
  await prepareZXingModule({
    overrides: {
      // `?v=` gives each version its own URL, so a cached old .wasm is never used with new code.
      locateFile: (file, prefix) =>
        file.endsWith(".wasm") ? `${WASM_DIRECTORY}${file}?v=${ZXING_WASM_VERSION}` : prefix + file,
    },
    fireImmediately: true,
  });
  return new BarcodeDetector({ formats: SCAN_FORMATS });
};

let detector: Promise<IBarcodeDetector> | undefined;

/** The detector, created once and reused by every scan. */
export const getBarcodeDetector = (): Promise<IBarcodeDetector> => {
  if (!detector) {
    const created = (async () =>
      (await createNativeDetector()) ?? (await createPolyfillDetector()))();
    detector = created;
    // If it failed (say, the .wasm couldn't download while offline), the next scan tries again.
    created.catch(() => {
      if (detector === created) detector = undefined;
    });
  }
  return detector;
};
