import { clampByte, luminance } from "./color";

export type LevelChannel = "master" | "red" | "green" | "blue" | "alpha";

export interface LevelSettings {
  black: number;
  gamma: number;
  white: number;
}

export type LevelsState = Record<LevelChannel, LevelSettings>;

export function defaultLevelSettings(): LevelSettings {
  return {
    black: 0,
    gamma: 1,
    white: 255,
  };
}

export function createDefaultLevelsState(): LevelsState {
  return {
    master: defaultLevelSettings(),
    red: defaultLevelSettings(),
    green: defaultLevelSettings(),
    blue: defaultLevelSettings(),
    alpha: defaultLevelSettings(),
  };
}

export function buildLevelsLut(settings: LevelSettings): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  const black = Math.max(0, Math.min(254, Math.round(settings.black)));
  const white = Math.max(black + 1, Math.min(255, Math.round(settings.white)));
  const gamma = Math.max(0.1, Math.min(9.9, settings.gamma));

  for (let value = 0; value < 256; value += 1) {
    if (value <= black) {
      lut[value] = 0;
    } else if (value >= white) {
      lut[value] = 255;
    } else {
      const normalized = (value - black) / (white - black);
      lut[value] = clampByte(Math.pow(normalized, 1 / gamma) * 255);
    }
  }

  return lut;
}

export function applyLevels(source: ImageData, levels: LevelsState): ImageData {
  const output = new Uint8ClampedArray(source.data.length);
  const master = buildLevelsLut(levels.master);
  const red = buildLevelsLut(levels.red);
  const green = buildLevelsLut(levels.green);
  const blue = buildLevelsLut(levels.blue);
  const alpha = buildLevelsLut(levels.alpha);

  for (let i = 0; i < source.data.length; i += 4) {
    output[i] = red[master[source.data[i]]];
    output[i + 1] = green[master[source.data[i + 1]]];
    output[i + 2] = blue[master[source.data[i + 2]]];
    output[i + 3] = alpha[source.data[i + 3]];
  }

  return new ImageData(output, source.width, source.height);
}

export function computeHistogram(source: ImageData, channel: LevelChannel): number[] {
  const histogram = new Array<number>(256).fill(0);

  for (let i = 0; i < source.data.length; i += 4) {
    let value = 0;
    if (channel === "master") {
      value = luminance(source.data[i], source.data[i + 1], source.data[i + 2]);
    } else if (channel === "red") {
      value = source.data[i];
    } else if (channel === "green") {
      value = source.data[i + 1];
    } else if (channel === "blue") {
      value = source.data[i + 2];
    } else {
      value = source.data[i + 3];
    }
    histogram[value] += 1;
  }

  return histogram;
}
