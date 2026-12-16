export interface ICropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A centred rectangle covering the given fractions of the frame's width and height. */
export const getCentreCrop = (
  frameWidth: number,
  frameHeight: number,
  widthFraction: number,
  heightFraction = widthFraction,
): ICropRect => {
  const width = Math.max(1, Math.round(frameWidth * widthFraction));
  const height = Math.max(1, Math.round(frameHeight * heightFraction));
  return {
    x: Math.round((frameWidth - width) / 2),
    y: Math.round((frameHeight - height) / 2),
    width,
    height,
  };
};

/** The scale that fits a size within `maxSide` on its longer side. Never enlarges. */
export const scaleToFit = (width: number, height: number, maxSide: number): number =>
  Math.min(1, maxSide / Math.max(width, height));
