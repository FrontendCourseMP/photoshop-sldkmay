export function clampByte(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function luminance(r: number, g: number, b: number): number {
  return clampByte(0.2126 * r + 0.7152 * g + 0.0722 * b);
}

function pivotRgb(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

function pivotLab(value: number): number {
  const epsilon = 216 / 24389;
  const kappa = 24389 / 27;
  return value > epsilon ? Math.cbrt(value) : (kappa * value + 16) / 116;
}

export function rgbToLab(r: number, g: number, b: number) {
  const sr = pivotRgb(r);
  const sg = pivotRgb(g);
  const sb = pivotRgb(b);

  const x = sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375;
  const y = sr * 0.2126729 + sg * 0.7151522 + sb * 0.072175;
  const z = sr * 0.0193339 + sg * 0.119192 + sb * 0.9503041;

  const fx = pivotLab(x / 0.95047);
  const fy = pivotLab(y / 1);
  const fz = pivotLab(z / 1.08883);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}
