import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyLevels,
  computeHistogram,
  createDefaultLevelsState,
  type LevelChannel,
  type LevelSettings,
  type LevelsState,
} from "../lib/levels";

const CHANNELS: Array<{ id: LevelChannel; label: string }> = [
  { id: "master", label: "Общий" },
  { id: "red", label: "Красный" },
  { id: "green", label: "Зеленый" },
  { id: "blue", label: "Синий" },
  { id: "alpha", label: "Альфа" },
];

interface LevelsDialogProps {
  source: ImageData;
  onPreview: (imageData: ImageData | null) => void;
  onCancel: () => void;
  onApply: (imageData: ImageData) => void;
}

export function LevelsDialog({ source, onPreview, onCancel, onApply }: LevelsDialogProps) {
  const [levels, setLevels] = useState<LevelsState>(() => createDefaultLevelsState());
  const [selectedChannel, setSelectedChannel] = useState<LevelChannel>("master");
  const [histogramMode, setHistogramMode] = useState<"linear" | "log">("linear");
  const [preview, setPreview] = useState(true);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  useEffect(() => {
    if (!preview) {
      onPreview(null);
      return;
    }
    const frame = requestAnimationFrame(() => onPreview(applyLevels(source, levels)));
    return () => cancelAnimationFrame(frame);
  }, [source, levels, preview, onPreview]);

  const histogram = useMemo(() => computeHistogram(source, selectedChannel), [source, selectedChannel]);
  const maxHistogram = Math.max(
    1,
    ...histogram.map((value) => (histogramMode === "log" ? Math.log10(value + 1) : value)),
  );
  const settings = levels[selectedChannel];

  const updateSetting = (patch: Partial<LevelSettings>) => {
    setLevels((current) => {
      const nextSettings = { ...current[selectedChannel], ...patch };
      nextSettings.black = Math.max(0, Math.min(254, Math.round(nextSettings.black)));
      nextSettings.white = Math.max(1, Math.min(255, Math.round(nextSettings.white)));
      if (nextSettings.black >= nextSettings.white) {
        if (patch.black !== undefined) {
          nextSettings.black = nextSettings.white - 1;
        } else {
          nextSettings.white = nextSettings.black + 1;
        }
      }
      nextSettings.gamma = Math.max(0.1, Math.min(9.9, Number(nextSettings.gamma.toFixed(2))));
      return {
        ...current,
        [selectedChannel]: nextSettings,
      };
    });
  };

  const requestClose = () => {
    onPreview(null);
    onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-backdrop levels-backdrop"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <section className="dialog levels-dialog">
        <header className="dialog-header">
          <h2>Уровни</h2>
          <button type="button" className="icon-button" onClick={requestClose}>
            x
          </button>
        </header>

        <div className="dialog-grid">
          <label>
            Канал
            <select value={selectedChannel} onChange={(event) => setSelectedChannel(event.target.value as LevelChannel)}>
              {CHANNELS.map((channel) => (
                <option key={channel.id} value={channel.id}>
                  {channel.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Гистограмма
            <select value={histogramMode} onChange={(event) => setHistogramMode(event.target.value as "linear" | "log")}>
              <option value="linear">Линейная</option>
              <option value="log">Логарифмическая</option>
            </select>
          </label>
        </div>

        <div className="histogram" aria-label={`Гистограмма: ${selectedChannel}`}>
          {histogram.map((value, index) => {
            const normalizedValue = histogramMode === "log" ? Math.log10(value + 1) : value;
            return (
              <span
                key={index}
                style={{ height: `${Math.max(2, (normalizedValue / maxHistogram) * 100)}%` }}
              />
            );
          })}
        </div>

        <div className="levels-controls">
          <label>
            Черная точка
            <input
              type="range"
              min={0}
              max={254}
              value={settings.black}
              onChange={(event) => updateSetting({ black: Number(event.target.value) })}
            />
            <input
              type="number"
              min={0}
              max={254}
              value={settings.black}
              onChange={(event) => updateSetting({ black: Number(event.target.value) })}
            />
          </label>
          <label>
            Гамма
            <input
              type="range"
              min={0.1}
              max={9.9}
              step={0.1}
              style={{ direction: "rtl" }}
              value={settings.gamma}
              onChange={(event) => updateSetting({ gamma: Number(event.target.value) })}
            />
            <input
              type="number"
              min={0.1}
              max={9.9}
              step={0.1}
              value={settings.gamma}
              onChange={(event) => updateSetting({ gamma: Number(event.target.value) })}
            />
          </label>
          <label>
            Белая точка
            <input
              type="range"
              min={1}
              max={255}
              value={settings.white}
              onChange={(event) => updateSetting({ white: Number(event.target.value) })}
            />
            <input
              type="number"
              min={1}
              max={255}
              value={settings.white}
              onChange={(event) => updateSetting({ white: Number(event.target.value) })}
            />
          </label>
        </div>

        <label className="check-row">
          <input type="checkbox" checked={preview} onChange={(event) => setPreview(event.target.checked)} />
          Предпросмотр
        </label>

        <footer className="dialog-actions">
          <button type="button" onClick={() => setLevels(createDefaultLevelsState())}>
            Сброс
          </button>
          <button type="button" onClick={requestClose}>
            Отмена
          </button>
          <button type="button" className="primary" onClick={() => onApply(applyLevels(source, levels))}>
            Применить
          </button>
        </footer>
      </section>
    </dialog>
  );
}
