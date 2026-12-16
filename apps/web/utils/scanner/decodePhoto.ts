import { cropToImageData } from "@/utils/scanner/cropToImageData";
import type { IBarcodeDetector } from "@/utils/scanner/getBarcodeDetector";
import { getCentreCrop } from "@/utils/scanner/getCentreCrop";

export interface IPhotoAttempt {
  /** How much of the photo, from the centre: 0.6 is the middle 60% of its width and height. */
  fraction: number;
  rotation: 0 | 90;
}

/**
 * A photo is bigger and less predictable than a live frame, so it gets several tries: crops of
 * different sizes (the barcode may be small in the middle, or fill the picture), each upright and
 * turned a quarter, so a code photographed sideways reads too.
 */
export const PHOTO_ATTEMPTS: readonly IPhotoAttempt[] = [0.6, 0.3, 0.85, 1].flatMap((fraction) =>
  [0, 90].map((rotation) => ({ fraction, rotation: rotation as 0 | 90 })),
);

const PHOTO_MAX_SIDE = 1_024;

/**
 * The photo version of the "seen twice" rule: tries each attempt in order and returns the first
 * code that two different attempts read, or null.
 */
export const findCodeReadTwice = async <TAttempt>(
  attempts: readonly TAttempt[],
  read: (attempt: TAttempt) => Promise<readonly string[]>,
): Promise<string | null> => {
  const seen = new Set<string>();
  for (const attempt of attempts) {
    // Each attempt counts once per code, even if it found the same code twice.
    for (const code of new Set(await read(attempt))) {
      if (seen.has(code)) return code;
      seen.add(code);
    }
  }
  return null;
};

/** Reads a barcode from a photo ("Take a photo instead"). Null when nothing could be read for sure. */
export const decodePhoto = async (
  photo: Blob,
  detector: IBarcodeDetector,
): Promise<string | null> => {
  // Browsers apply the photo's EXIF orientation here, so the image is the way up it was taken.
  const image = await createImageBitmap(photo);
  try {
    return await findCodeReadTwice(PHOTO_ATTEMPTS, async ({ fraction, rotation }) => {
      const crop = getCentreCrop(image.width, image.height, fraction);
      const pixels = cropToImageData(image, crop, { maxSide: PHOTO_MAX_SIDE, rotation });
      const barcodes = await detector.detect(pixels).catch(() => []);
      return barcodes.map((barcode) => barcode.rawValue).filter((code) => code !== "");
    });
  } finally {
    image.close();
  }
};
