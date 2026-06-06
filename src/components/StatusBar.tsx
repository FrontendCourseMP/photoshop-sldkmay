import type { PickedPixel } from "../App";

interface StatusBarProps {
  width?: number;
  height?: number;
  colorDepth?: string;
  scale: number;
  status: string;
  pickedPixel: PickedPixel | null;
  onScaleChange: (scale: number) => void;
}

export function StatusBar({
  width,
  height,
  colorDepth,
  scale,
  status,
  pickedPixel,
  onScaleChange,
}: StatusBarProps) {
  const scalePercent = Math.round(scale * 100);

  return (
    <footer className="status-bar">
      <span>{width && height ? `${width} x ${height}` : "Нет изображения"}</span>
      <span>{colorDepth ?? "Глубина -"}</span>
      <label className="scale-control">
        Масштаб
        <input
          type="range"
          min={12}
          max={300}
          value={scalePercent}
          onChange={(event) => onScaleChange(Number(event.target.value) / 100)}
        />
        <input
          type="number"
          min={12}
          max={300}
          value={scalePercent}
          onChange={(event) => onScaleChange(Number(event.target.value) / 100)}
        />
        <span>%</span>
      </label>
      {pickedPixel ? (
        <span className="pixel-readout">
          X {pickedPixel.x}, Y {pickedPixel.y} | RGB {pickedPixel.r}, {pickedPixel.g}, {pickedPixel.b} | LAB{" "}
          {pickedPixel.lab.l.toFixed(1)}, {pickedPixel.lab.a.toFixed(1)}, {pickedPixel.lab.b.toFixed(1)}
        </span>
      ) : (
        <span className="pixel-readout muted">Нет пробы</span>
      )}
      <span className="status-message">{status}</span>
    </footer>
  );
}
