/**
 * Draws the app icons: a safety-yellow square with black barcode bars. The output is committed,
 * so run this only after changing the design: `npm run icons -w @stock-sales/web`.
 *
 *   public/icons/icon-192.png, icon-512.png   the manifest's icons
 *   public/icons/icon-maskable-512.png        Android's adaptive icon (bars inside the safe zone)
 *   app/apple-icon.png                        iPhone home screen (180 × 180)
 *   app/icon.svg                              the browser tab's favicon
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { crc32, deflateSync } from "node:zlib";

const YELLOW = [0xff, 0xe6, 0x00] as const; // #ffe600, the Scan button's colour
const BLACK = [0x11, 0x11, 0x10] as const; // #111110, the app's text colour

/** Widths of the bars and of the gaps between them, in units: it reads as a barcode. */
const BARS = [3, 1, 2, 1, 1, 3, 1, 2, 1, 1, 3];
const GAPS = [1, 2, 1, 1, 2, 1, 1, 2, 1, 1];
const UNITS = [...BARS, ...GAPS].reduce((sum, width) => sum + width, 0);

interface IBar {
  x: number;
  width: number;
}

/**
 * The bars for an icon of `size` px, with the barcode taking `widthShare` of the width and
 * `heightShare` of the height, centred.
 */
const layoutBars = (size: number, widthShare: number, heightShare: number) => {
  const unit = Math.max(1, Math.floor((size * widthShare) / UNITS));
  const height = Math.round(size * heightShare);
  let x = Math.round((size - unit * UNITS) / 2);
  const bars: IBar[] = [];
  BARS.forEach((barUnits, index) => {
    bars.push({ x, width: barUnits * unit });
    x += (barUnits + (GAPS[index] ?? 0)) * unit;
  });
  return { bars, top: Math.round((size - height) / 2), height };
};

const pngChunk = (type: string, data: Buffer): Buffer => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
};

/** An opaque RGB PNG of the icon. */
const drawPng = (size: number, widthShare: number, heightShare: number): Buffer => {
  const { bars, top, height } = layoutBars(size, widthShare, heightShare);
  const rowLength = size * 3 + 1; // each row starts with its filter type (0: none)
  const pixels = Buffer.alloc(rowLength * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const isBar =
        y >= top && y < top + height && bars.some((bar) => x >= bar.x && x < bar.x + bar.width);
      pixels.set(isBar ? BLACK : YELLOW, y * rowLength + 1 + x * 3);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(pixels, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
};

/** The favicon: the same design with rounded corners, drawn on a 64-unit grid. */
const drawSvg = (): string => {
  const size = 64;
  const { bars, top, height } = layoutBars(size, 0.66, 0.5);
  const toHex = (rgb: readonly number[]) =>
    `#${rgb.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
  const rects = bars
    .map((bar) => `<rect x="${bar.x}" y="${top}" width="${bar.width}" height="${height}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="14" fill="${toHex(YELLOW)}"/><g fill="${toHex(BLACK)}">${rects}</g></svg>\n`;
};

const webRoot = path.join(import.meta.dirname, "..");
const write = (file: string, content: Buffer | string) => {
  writeFileSync(path.join(webRoot, file), content);
  console.log(`Wrote ${file}`);
};

// Full-bleed squares. The barcode fills about 60% of the width.
write("public/icons/icon-192.png", drawPng(192, 0.6, 0.48));
write("public/icons/icon-512.png", drawPng(512, 0.6, 0.48));
write("app/apple-icon.png", drawPng(180, 0.6, 0.48));
// Android may crop a maskable icon to a circle of 80% of its size, so the bars stay well inside.
write("public/icons/icon-maskable-512.png", drawPng(512, 0.48, 0.38));
write("app/icon.svg", drawSvg());
