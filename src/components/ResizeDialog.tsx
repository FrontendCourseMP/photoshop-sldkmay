import { useMemo, useState } from "react";
import { resizeImageData, type ResizeAlgorithm } from "../lib/resize";

interface ResizeDialogProps {
  source: ImageData;
  onCancel: () => void;
  onApply: (imageData: ImageData) => void;
}

const MAX_PIXELS = 16_000_000;

export function ResizeDialog({ source, onCancel, onApply }: ResizeDialogProps) {
  const [mode, setMode] = useState<"pixels" | "percent">("pixels");
  const [widthValue, setWidthValue] = useState(source.width);
  const [heightValue, setHeightValue] = useState(source.height);
  const [keepAspect, setKeepAspect] = useState(true);
  const [algorithm, setAlgorithm] = useState<ResizeAlgorithm>("bilinear");
  const ratio = source.width / source.height;

  const target = useMemo(() => {
    if (mode === "percent") {
      return {
        width: Math.max(1, Math.round((source.width * widthValue) / 100)),
        height: Math.max(1, Math.round((source.height * heightValue) / 100)),
      };
    }
    return {
      width: Math.max(1, Math.round(widthValue)),
      height: Math.max(1, Math.round(heightValue)),
    };
  }, [mode, widthValue, heightValue, source.width, source.height]);

  const valid = target.width > 0 && target.height > 0 && target.width * target.height <= MAX_PIXELS;

  const updateWidth = (value: number) => {
    setWidthValue(value);
    if (keepAspect) {
      setHeightValue(mode === "pixels" ? Math.max(1, Math.round(value / ratio)) : value);
    }
  };

  const updateHeight = (value: number) => {
    setHeightValue(value);
    if (keepAspect) {
      setWidthValue(mode === "pixels" ? Math.max(1, Math.round(value * ratio)) : value);
    }
  };

  return (
    <div className="modal-backdrop">
      <section className="dialog resize-dialog">
        <header className="dialog-header">
          <h2>Размер</h2>
          <button type="button" className="icon-button" onClick={onCancel}>
            x
          </button>
        </header>

        <div className="pixel-summary">
          <span>До: {(source.width * source.height).toLocaleString()} px</span>
          <span>После: {(target.width * target.height).toLocaleString()} px</span>
        </div>

        <div className="dialog-grid">
          <label>
            Режим
            <select
              value={mode}
              onChange={(event) => {
                const nextMode = event.target.value as "pixels" | "percent";
                setMode(nextMode);
                if (nextMode === "pixels") {
                  setWidthValue(source.width);
                  setHeightValue(source.height);
                } else {
                  setWidthValue(100);
                  setHeightValue(100);
                }
              }}
            >
              <option value="pixels">Пиксели</option>
              <option value="percent">Проценты</option>
            </select>
          </label>
          <label>
            Алгоритм
            <select value={algorithm} onChange={(event) => setAlgorithm(event.target.value as ResizeAlgorithm)}>
              <option value="nearest">Ближайший сосед</option>
              <option value="bilinear">Билинейная</option>
            </select>
          </label>
          <label>
            Ширина
            <input
              type="number"
              min={mode === "percent" ? 1 : 1}
              max={mode === "percent" ? 400 : 8000}
              value={widthValue}
              onChange={(event) => updateWidth(Number(event.target.value))}
            />
          </label>
          <label>
            Высота
            <input
              type="number"
              min={mode === "percent" ? 1 : 1}
              max={mode === "percent" ? 400 : 8000}
              value={heightValue}
              onChange={(event) => updateHeight(Number(event.target.value))}
            />
          </label>
        </div>

        <label className="check-row">
          <input type="checkbox" checked={keepAspect} onChange={(event) => setKeepAspect(event.target.checked)} />
          Сохранять пропорции
        </label>

        <p className="hint">
          {algorithm === "nearest"
            ? "Ближайший сосед берет один исходный пиксель и сохраняет жесткие края."
            : "Билинейная интерполяция смешивает соседние пиксели для более плавного масштаба."}
        </p>

        {!valid && <p className="error-text">Итоговый размер слишком большой.</p>}

        <footer className="dialog-actions">
          <button type="button" onClick={onCancel}>
            Отмена
          </button>
          <button
            type="button"
            className="primary"
            disabled={!valid}
            onClick={() => onApply(resizeImageData(source, target.width, target.height, algorithm))}
          >
            Применить
          </button>
        </footer>
      </section>
    </div>
  );
}
