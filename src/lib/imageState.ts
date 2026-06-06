export type ColorMode = "grayscale" | "grayscale-alpha" | "rgb" | "rgba";

export interface AppImage {
  imageData: ImageData;
  name: string;
  colorMode: ColorMode;
  gb7HasMask: boolean;
}

export const MIN_SCALE = 0.12;
export const MAX_SCALE = 3;

export function cloneImageData(source: ImageData): ImageData {
  return new ImageData(new Uint8ClampedArray(source.data), source.width, source.height);
}

export function inferColorMode(imageData: ImageData): ColorMode {
  let grayscale = true;
  let hasAlpha = false;

  for (let i = 0; i < imageData.data.length; i += 4) {
    const r = imageData.data[i];
    const g = imageData.data[i + 1];
    const b = imageData.data[i + 2];
    const a = imageData.data[i + 3];

    if (r !== g || r !== b) {
      grayscale = false;
    }
    if (a !== 255) {
      hasAlpha = true;
    }
    if (!grayscale && hasAlpha) {
      break;
    }
  }

  if (grayscale && hasAlpha) {
    return "grayscale-alpha";
  }
  if (grayscale) {
    return "grayscale";
  }
  if (hasAlpha) {
    return "rgba";
  }
  return "rgb";
}

export function makeAppImage(
  name: string,
  imageData: ImageData,
  colorMode = inferColorMode(imageData),
  gb7HasMask = false,
): AppImage {
  return {
    imageData,
    name,
    colorMode,
    gb7HasMask,
  };
}

export function updateImageData(image: AppImage, imageData: ImageData): AppImage {
  const colorMode = inferColorMode(imageData);

  return {
    ...image,
    imageData,
    colorMode,
    gb7HasMask: image.gb7HasMask && colorMode === "grayscale-alpha",
  };
}

export function colorDepthLabel(mode: ColorMode, gb7HasMask: boolean): string {
  if (mode === "grayscale") {
    return "Серый 8 бит";
  }
  if (mode === "grayscale-alpha") {
    return gb7HasMask ? "GB7 серый + маска" : "Серый + альфа 16 бит";
  }
  if (mode === "rgb") {
    return "RGB 24 бит";
  }
  return "RGBA 32 бит";
}

export function clampScale(value: number): number {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, value));
}

export function fitScaleToArea(
  imageWidth: number,
  imageHeight: number,
  areaWidth: number,
  areaHeight: number,
  padding = 50,
): number {
  const availableWidth = Math.max(1, areaWidth - padding * 2);
  const availableHeight = Math.max(1, areaHeight - padding * 2);
  return clampScale(Math.min(availableWidth / imageWidth, availableHeight / imageHeight));
}
