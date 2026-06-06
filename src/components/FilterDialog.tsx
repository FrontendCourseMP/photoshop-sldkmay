import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyKernelChunked,
  DEFAULT_EDGE_HANDLING,
  DEFAULT_FILTER_CHANNELS,
  DEFAULT_FILTER_KERNEL,
  FILTER_PRESETS,
  type EdgeHandling,
  type FilterChannel,
} from "../lib/filters";

interface FilterDialogProps {
  source: ImageData;
  onPreview: (imageData: ImageData | null) => void;
  onCancel: () => void;
  onApply: (imageData: ImageData) => void;
}

export function FilterDialog({ source, onPreview, onCancel, onApply }: FilterDialogProps) {
  const [preset, setPreset] = useState("Без изменений");
  const [kernel, setKernel] = useState<number[]>(() => [...DEFAULT_FILTER_KERNEL]);
  const [channels, setChannels] = useState<Record<FilterChannel, boolean>>(() => ({ ...DEFAULT_FILTER_CHANNELS }));
  const [edgeHandling, setEdgeHandling] = useState<EdgeHandling>(DEFAULT_EDGE_HANDLING);
  const [preview, setPreview] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const requestId = useRef(0);

  const previewKey = useMemo(
    () => JSON.stringify({ kernel, channels, edgeHandling, preview }),
    [kernel, channels, edgeHandling, preview],
  );

  useEffect(() => {
    requestId.current += 1;
    const id = requestId.current;

    if (!preview) {
      onPreview(null);
      setBusy(false);
      setProgress(0);
      return;
    }

    setBusy(true);
    setProgress(0);
    applyKernelChunked(source, kernel, channels, edgeHandling, (value) => {
      if (requestId.current === id) {
        setProgress(value);
      }
    })
      .then((result) => {
        if (requestId.current === id) {
          onPreview(result);
          setBusy(false);
        }
      })
      .catch(() => {
        if (requestId.current === id) {
          setBusy(false);
        }
      });
  }, [source, previewKey, onPreview]);

  const reset = () => {
    setPreset("Без изменений");
    setKernel([...DEFAULT_FILTER_KERNEL]);
    setChannels({ ...DEFAULT_FILTER_CHANNELS });
    setEdgeHandling(DEFAULT_EDGE_HANDLING);
  };

  const closeWithoutApply = () => {
    requestId.current += 1;
    onPreview(null);
    onCancel();
  };

  const apply = async () => {
    requestId.current += 1;
    const id = requestId.current;
    setBusy(true);
    setProgress(0);
    const result = await applyKernelChunked(source, kernel, channels, edgeHandling, (value) => {
      if (requestId.current === id) {
        setProgress(value);
      }
    });
    if (requestId.current === id) {
      onApply(result);
    }
  };

  return (
    <div className="modal-backdrop">
      <section className="dialog filter-dialog">
        <header className="dialog-header">
          <h2>Фильтр</h2>
          <button type="button" className="icon-button" onClick={closeWithoutApply}>
            x
          </button>
        </header>

        <div className="dialog-grid">
          <label>
            Пресет
            <select
              value={preset}
              onChange={(event) => {
                const selected = FILTER_PRESETS.find((item) => item.name === event.target.value);
                if (selected) {
                  setPreset(selected.name);
                  setKernel([...selected.kernel]);
                }
              }}
            >
              {preset === "Свое ядро" && <option value="Свое ядро">Свое ядро</option>}
              {FILTER_PRESETS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Края
            <select value={edgeHandling} onChange={(event) => setEdgeHandling(event.target.value as EdgeHandling)}>
              <option value="black">Черный</option>
              <option value="white">Белый</option>
              <option value="clamp">Копировать край</option>
            </select>
          </label>
        </div>

        <div className="kernel-grid" aria-label="Ядро 3 на 3">
          {kernel.map((value, index) => (
            <input
              key={index}
              type="number"
              step="0.01"
              value={Number(value.toFixed(4))}
              onChange={(event) => {
                const next = [...kernel];
                next[index] = Number(event.target.value);
                setKernel(next);
                setPreset("Свое ядро");
              }}
            />
          ))}
        </div>

        <fieldset className="channel-checks">
          <legend>Каналы</legend>
          {(Object.keys(channels) as FilterChannel[]).map((channel) => (
            <label key={channel}>
              <input
                type="checkbox"
                checked={channels[channel]}
                onChange={(event) => setChannels((current) => ({ ...current, [channel]: event.target.checked }))}
              />
              {channel === "red" ? "Красный" : channel === "green" ? "Зеленый" : channel === "blue" ? "Синий" : "Альфа"}
            </label>
          ))}
        </fieldset>

        <label className="check-row">
          <input type="checkbox" checked={preview} onChange={(event) => setPreview(event.target.checked)} />
          Предпросмотр
        </label>

        {busy && <p className="hint">Обработка {Math.round(progress * 100)}%</p>}

        <footer className="dialog-actions">
          <button type="button" onClick={reset}>
            Сброс
          </button>
          <button type="button" onClick={closeWithoutApply}>
            Отмена
          </button>
          <button type="button" className="primary" disabled={busy} onClick={apply}>
            Применить
          </button>
        </footer>
      </section>
    </div>
  );
}
