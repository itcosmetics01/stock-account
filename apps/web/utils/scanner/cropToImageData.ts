import { scaleToFit, type ICropRect } from "@/utils/scanner/getCentreCrop";

interface IScanCanvas {
  canvas: OffscreenCanvas | HTMLCanvasElement;
  context: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
}

let scanCanvas: IScanCanvas | undefined;

/**
 * One canvas, reused for every frame. An OffscreenCanvas where the browser can draw on one (Safari
 * only since 16.4), otherwise a detached <canvas>. `willReadFrequently` keeps the pixels in memory
 * for the decoder.
 */
const getScanCanvas = (): IScanCanvas => {
  if (scanCanvas) return scanCanvas;
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(1, 1);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context) return (scanCanvas = { canvas, context });
  }
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser can't draw on a canvas");
  return (scanCanvas = { canvas, context });
};

interface ICropOptions {
  /** The longest side of the result. Smaller images decode faster. */
  maxSide: number;
  /** 90 turns the crop a quarter turn clockwise, for a barcode photographed sideways. */
  rotation?: 0 | 90;
}

/** Draws part of a video frame or image, scaled down and optionally rotated, and returns its pixels. */
export const cropToImageData = (
  source: CanvasImageSource,
  crop: ICropRect,
  { maxSide, rotation = 0 }: ICropOptions,
): ImageData => {
  const scale = scaleToFit(crop.width, crop.height, maxSide);
  const drawWidth = Math.max(1, Math.round(crop.width * scale));
  const drawHeight = Math.max(1, Math.round(crop.height * scale));
  const [width, height] = rotation === 90 ? [drawHeight, drawWidth] : [drawWidth, drawHeight];

  const { canvas, context } = getScanCanvas();
  canvas.width = width; // Resizing also clears the canvas and resets its transform.
  canvas.height = height;
  if (rotation === 90) {
    context.translate(width / 2, height / 2);
    context.rotate(Math.PI / 2);
    context.translate(-drawWidth / 2, -drawHeight / 2);
  }
  context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, drawWidth, drawHeight);
  return context.getImageData(0, 0, width, height);
};
