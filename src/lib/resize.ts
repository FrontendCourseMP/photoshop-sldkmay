import { clampByte } from "./color";

export type ResizeAlgorithm = "nearest" | "bilinear";

export function resizeImageData(
  source: ImageData,
  width: number,
  height: number,
  algorithm: ResizeAlgorithm,
): ImageData {
  if (algorithm === "nearest") {
    return resizeNearest(source, width, height);
  }
  return resizeBilinear(source, width, height);
}

function resizeNearest(source: ImageData, width: number, height: number): ImageData {
  const output = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    const sourceY = Math.min(source.height - 1, Math.max(0, Math.floor((y / height) * source.height)));
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(source.width - 1, Math.max(0, Math.floor((x / width) * source.width)));
      const sourceIndex = (sourceY * source.width + sourceX) * 4;
      const outputIndex = (y * width + x) * 4;
      output[outputIndex] = source.data[sourceIndex];
      output[outputIndex + 1] = source.data[sourceIndex + 1];
      output[outputIndex + 2] = source.data[sourceIndex + 2];
      output[outputIndex + 3] = source.data[sourceIndex + 3];
    }
  }

  return new ImageData(output, width, height);
}

function resizeBilinear(source: ImageData, width: number, height: number): ImageData {
  const output = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    const sourceY = (y + 0.5) * (source.height / height) - 0.5;
    const y0 = Math.max(0, Math.floor(sourceY));
    const y1 = Math.min(source.height - 1, y0 + 1);
    const ty = Math.max(0, Math.min(1, sourceY - y0));

    for (let x = 0; x < width; x += 1) {
      const sourceX = (x + 0.5) * (source.width / width) - 0.5;
      const x0 = Math.max(0, Math.floor(sourceX));
      const x1 = Math.min(source.width - 1, x0 + 1);
      const tx = Math.max(0, Math.min(1, sourceX - x0));
      const outputIndex = (y * width + x) * 4;

      for (let channel = 0; channel < 4; channel += 1) {
        const topLeft = source.data[(y0 * source.width + x0) * 4 + channel];
        const topRight = source.data[(y0 * source.width + x1) * 4 + channel];
        const bottomLeft = source.data[(y1 * source.width + x0) * 4 + channel];
        const bottomRight = source.data[(y1 * source.width + x1) * 4 + channel];
        const top = topLeft * (1 - tx) + topRight * tx;
        const bottom = bottomLeft * (1 - tx) + bottomRight * tx;
        output[outputIndex + channel] = clampByte(top * (1 - ty) + bottom * ty);
      }
    }
  }

  return new ImageData(output, width, height);
}
