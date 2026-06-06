import { clampByte } from "./color";
import { cloneImageData } from "./imageState";

export type FilterChannel = "red" | "green" | "blue" | "alpha";
export type EdgeHandling = "black" | "white" | "clamp";

export interface FilterPreset {
  name: string;
  kernel: number[];
}

export const FILTER_PRESETS: FilterPreset[] = [
  { name: "Без изменений", kernel: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
  { name: "Резкость", kernel: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  { name: "Гауссово размытие 3x3", kernel: [1 / 16, 2 / 16, 1 / 16, 2 / 16, 4 / 16, 2 / 16, 1 / 16, 2 / 16, 1 / 16] },
  { name: "Размытие 3x3", kernel: [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9] },
  { name: "Прюитт X", kernel: [-1, 0, 1, -1, 0, 1, -1, 0, 1] },
  { name: "Прюитт Y", kernel: [-1, -1, -1, 0, 0, 0, 1, 1, 1] },
];

export const DEFAULT_FILTER_KERNEL = FILTER_PRESETS[0].kernel;
export const DEFAULT_FILTER_CHANNELS: Record<FilterChannel, boolean> = {
  red: true,
  green: true,
  blue: true,
  alpha: false,
};
export const DEFAULT_EDGE_HANDLING: EdgeHandling = "clamp";

const CHANNEL_OFFSETS: Record<FilterChannel, number> = {
  red: 0,
  green: 1,
  blue: 2,
  alpha: 3,
};

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

export async function applyKernelChunked(
  source: ImageData,
  kernel: number[],
  channels: Record<FilterChannel, boolean>,
  edgeHandling: EdgeHandling,
  onProgress?: (progress: number) => void,
): Promise<ImageData> {
  const output = cloneImageData(source);
  const activeChannels = (Object.keys(channels) as FilterChannel[])
    .filter((channel) => channels[channel])
    .map((channel) => CHANNEL_OFFSETS[channel]);

  if (activeChannels.length === 0) {
    return output;
  }

  const rowsPerChunk = Math.max(1, Math.floor(65000 / source.width));
  let row = 0;

  const readValue = (x: number, y: number, channel: number): number => {
    let nx = x;
    let ny = y;
    if (x < 0 || y < 0 || x >= source.width || y >= source.height) {
      if (edgeHandling === "black") {
        return 0;
      }
      if (edgeHandling === "white") {
        return 255;
      }
      nx = Math.max(0, Math.min(source.width - 1, x));
      ny = Math.max(0, Math.min(source.height - 1, y));
    }
    return source.data[(ny * source.width + nx) * 4 + channel];
  };

  while (row < source.height) {
    const endRow = Math.min(source.height, row + rowsPerChunk);

    for (let y = row; y < endRow; y += 1) {
      for (let x = 0; x < source.width; x += 1) {
        const outputIndex = (y * source.width + x) * 4;

        for (const channel of activeChannels) {
          let sum = 0;
          for (let ky = -1; ky <= 1; ky += 1) {
            for (let kx = -1; kx <= 1; kx += 1) {
              const kernelIndex = (ky + 1) * 3 + (kx + 1);
              sum += readValue(x + kx, y + ky, channel) * kernel[kernelIndex];
            }
          }
          output.data[outputIndex + channel] = clampByte(sum);
        }
      }
    }

    row = endRow;
    onProgress?.(row / source.height);
    await nextFrame();
  }

  return output;
}
