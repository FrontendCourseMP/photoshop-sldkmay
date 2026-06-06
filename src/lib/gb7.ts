import { luminance } from "./color";

const SIGNATURE = [0x47, 0x42, 0x37, 0x1d];
const VERSION = 0x01;
const HEADER_SIZE = 12;

export interface Gb7DecodeResult {
  imageData: ImageData;
  hasMask: boolean;
}

export function decodeGb7(buffer: ArrayBuffer): Gb7DecodeResult {
  const bytes = new Uint8Array(buffer);

  if (bytes.length < HEADER_SIZE) {
    throw new Error("Файл GB7 слишком короткий.");
  }

  for (let i = 0; i < SIGNATURE.length; i += 1) {
    if (bytes[i] !== SIGNATURE[i]) {
      throw new Error("Некорректная сигнатура GB7.");
    }
  }

  if (bytes[4] !== VERSION) {
    throw new Error("Неподдерживаемая версия GB7.");
  }

  const flag = bytes[5];
  if ((flag & 0xfe) !== 0) {
    throw new Error("Во флаге GB7 используются зарезервированные биты.");
  }

  const view = new DataView(buffer);
  const width = view.getUint16(6, false);
  const height = view.getUint16(8, false);
  const reserved = view.getUint16(10, false);

  if (width === 0 || height === 0) {
    throw new Error("Размер GB7 должен быть положительным.");
  }

  if (reserved !== 0) {
    throw new Error("Зарезервированные байты GB7 должны быть 0x0000.");
  }

  const expectedSize = HEADER_SIZE + width * height;
  if (bytes.length !== expectedSize) {
    throw new Error(`Некорректный размер GB7. Ожидается ${expectedSize} байт.`);
  }

  const hasMask = (flag & 0x01) === 0x01;
  const output = new Uint8ClampedArray(width * height * 4);

  for (let i = 0; i < width * height; i += 1) {
    const packed = bytes[HEADER_SIZE + i];
    const gray7 = packed & 0x7f;
    const gray = Math.round((gray7 / 127) * 255);
    const mask = hasMask ? (packed & 0x80) !== 0 : false;
    const out = i * 4;

    output[out] = gray;
    output[out + 1] = gray;
    output[out + 2] = gray;
    output[out + 3] = hasMask ? (mask ? 255 : 0) : 255;
  }

  return {
    imageData: new ImageData(output, width, height),
    hasMask,
  };
}

export function encodeGb7(imageData: ImageData): Blob {
  const { width, height, data } = imageData;

  if (width < 1 || height < 1 || width > 0xffff || height > 0xffff) {
    throw new Error("GB7 поддерживает размеры от 1 до 65535 пикселей по каждой оси.");
  }

  const pixelCount = width * height;
  const hasMask = (() => {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) {
        return true;
      }
    }
    return false;
  })();

  const bytes = new Uint8Array(HEADER_SIZE + pixelCount);
  bytes.set(SIGNATURE, 0);
  bytes[4] = VERSION;
  bytes[5] = hasMask ? 0x01 : 0x00;
  bytes[6] = (width >> 8) & 0xff;
  bytes[7] = width & 0xff;
  bytes[8] = (height >> 8) & 0xff;
  bytes[9] = height & 0xff;
  bytes[10] = 0x00;
  bytes[11] = 0x00;

  for (let i = 0; i < pixelCount; i += 1) {
    const source = i * 4;
    const gray = luminance(data[source], data[source + 1], data[source + 2]);
    const gray7 = Math.max(0, Math.min(127, Math.round((gray / 255) * 127)));
    const maskBit = hasMask && data[source + 3] >= 128 ? 0x80 : 0x00;
    bytes[HEADER_SIZE + i] = gray7 | maskBit;
  }

  return new Blob([bytes], { type: "application/octet-stream" });
}
