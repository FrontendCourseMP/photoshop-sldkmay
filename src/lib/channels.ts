import type { ColorMode } from "./imageState";
import { luminance } from "./color";

export type ChannelId = "gray" | "red" | "green" | "blue" | "alpha" | "mask";

export interface ChannelDefinition {
  id: ChannelId;
  label: string;
}

export type ChannelVisibility = Record<ChannelId, boolean>;

export function createDefaultChannelVisibility(): ChannelVisibility {
  return {
    gray: true,
    red: true,
    green: true,
    blue: true,
    alpha: true,
    mask: true,
  };
}

export function getChannelsForImage(mode: ColorMode, gb7HasMask: boolean): ChannelDefinition[] {
  if (mode === "grayscale") {
    return [{ id: "gray", label: "Серый" }];
  }
  if (mode === "grayscale-alpha") {
    return [
      { id: "gray", label: "Серый" },
      { id: gb7HasMask ? "mask" : "alpha", label: gb7HasMask ? "Маска" : "Альфа" },
    ];
  }
  if (mode === "rgb") {
    return [
      { id: "red", label: "Красный" },
      { id: "green", label: "Зеленый" },
      { id: "blue", label: "Синий" },
    ];
  }
  return [
    { id: "red", label: "Красный" },
    { id: "green", label: "Зеленый" },
    { id: "blue", label: "Синий" },
    { id: "alpha", label: "Альфа" },
  ];
}

export function createDisplayImageData(
  source: ImageData,
  mode: ColorMode,
  gb7HasMask: boolean,
  visibility: ChannelVisibility,
): ImageData {
  const output = new Uint8ClampedArray(source.data.length);
  const hasAlphaChannel = mode === "rgba" || mode === "grayscale-alpha";
  const alphaVisible =
    mode === "grayscale-alpha"
      ? gb7HasMask
        ? visibility.mask
        : visibility.alpha
      : mode === "rgba"
        ? visibility.alpha
        : false;
  const grayMode = mode === "grayscale" || mode === "grayscale-alpha";
  const colorVisible = grayMode
    ? visibility.gray
    : visibility.red || visibility.green || visibility.blue;
  const onlyAlphaVisible = hasAlphaChannel && alphaVisible && !colorVisible;

  for (let i = 0; i < source.data.length; i += 4) {
    const r = source.data[i];
    const g = source.data[i + 1];
    const b = source.data[i + 2];
    const a = source.data[i + 3];

    if (onlyAlphaVisible) {
      output[i] = a;
      output[i + 1] = a;
      output[i + 2] = a;
      output[i + 3] = 255;
      continue;
    }

    if (grayMode) {
      const gray = visibility.gray ? luminance(r, g, b) : 0;
      output[i] = gray;
      output[i + 1] = gray;
      output[i + 2] = gray;
      output[i + 3] = hasAlphaChannel && alphaVisible ? a : 255;
      continue;
    }

    output[i] = visibility.red ? r : 0;
    output[i + 1] = visibility.green ? g : 0;
    output[i + 2] = visibility.blue ? b : 0;
    output[i + 3] = hasAlphaChannel && alphaVisible ? a : 255;
  }

  return new ImageData(output, source.width, source.height);
}

export function makeChannelThumbnail(source: ImageData, channel: ChannelId): string {
  const maxWidth = 86;
  const maxHeight = 58;
  const scale = Math.min(maxWidth / source.width, maxHeight / source.height, 1);
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const data = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.min(source.width - 1, Math.floor((x / width) * source.width));
      const sourceY = Math.min(source.height - 1, Math.floor((y / height) * source.height));
      const sourceIndex = (sourceY * source.width + sourceX) * 4;
      const outputIndex = (y * width + x) * 4;
      let value = 0;

      if (channel === "red") {
        value = source.data[sourceIndex];
      } else if (channel === "green") {
        value = source.data[sourceIndex + 1];
      } else if (channel === "blue") {
        value = source.data[sourceIndex + 2];
      } else if (channel === "alpha" || channel === "mask") {
        value = source.data[sourceIndex + 3];
      } else {
        value = luminance(source.data[sourceIndex], source.data[sourceIndex + 1], source.data[sourceIndex + 2]);
      }

      data[outputIndex] = value;
      data[outputIndex + 1] = value;
      data[outputIndex + 2] = value;
      data[outputIndex + 3] = 255;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    return "";
  }
  context.putImageData(new ImageData(data, width, height), 0, 0);
  return canvas.toDataURL("image/png");
}
