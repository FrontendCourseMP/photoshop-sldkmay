import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyKernelChunked,
  DEFAULT_EDGE_HANDLING,
  DEFAULT_FILTER_KERNEL,
  FILTER_PRESETS,
  type EdgeHandling,
  type FilterChannel,
} from "../lib/filters";
import type { ColorMode } from "../lib/imageState";

type UiChannel = "gray" | "red" | "green" | "blue" | "alpha";
type UiSelection = Record<UiChannel, boolean>;

interface UiChannelDef {
  id: UiChannel;
  label: string;
}

function getFilterChannels(mode: ColorMode, gb7HasMask: boolean): UiChannelDef[] {
  if (mode === "grayscale") {
    return [{ id: "gray", label: "Серый" }];
  }
  if (mode === "grayscale-alpha") {
    return [
      { id: "gray", label: "Серый" },
      { id: "alpha", label: gb7HasMask ? "Маска" : "Альфа" },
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

function defaultSelection(defs: UiChannelDef[]): UiSelection {
  const selection: UiSelection = { gray: false, red: false, green: false, blue: false, alpha: false };
  for (const def of defs) {
    selection[def.id] = def.id !== "alpha";
  }
  return selection;
}

function toFilterChannels(mode: ColorMode, selection: UiSelection): Record<FilterChannel, boolean> {
  if (mode === "grayscale" || mode === "grayscale-alpha") {
    return { red: selection.gray, green: selection.gray, blue: selection.gray, alpha: selection.alpha };
  }
  return { red: selection.red, green: selection.green, blue: selection.blue, alpha: selection.alpha };
}

interface FilterDialogProps {
  source: ImageData;
  colorMode: ColorMode;
  gb7HasMask: boolean;
  onPreview: (imageData: ImageData | null) => void;
  onCancel: () => void;
  onApply: (imageData: ImageData) => void;
}

export function FilterDialog({ source, colorMode, gb7HasMask, onPreview, onCancel, onApply }: FilterDialogProps) {
  const channelDefs = useMemo(() => getFilterChannels(colorMode, gb7HasMask), [colorMode, gb7HasMask]);
  const [preset, setPreset] = useState("Без изменений");
  const [kernel, setKernel] = useState<number[]>(() => [...DEFAULT_FILTER_KERNEL]);
  const [selection, setSelection] = useState<UiSelection>(() => defaultSelection(channelDefs));
  const [edgeHandling, setEdgeHandling] = useState<EdgeHandling>(DEFAULT_EDGE_HANDLING);
  const [preview, setPreview] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const requestId = useRef(0);

  const channels = useMemo(() => toFilterChannels(colorMode, selection), [colorMode, selection]);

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
    setSelection(defaultSelection(channelDefs));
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
          {channelDefs.map((channel) => (
            <label key={channel.id}>
              <input
                type="checkbox"
                checked={selection[channel.id]}
                onChange={(event) =>
                  setSelection((current) => ({ ...current, [channel.id]: event.target.checked }))
                }
              />
              {channel.label}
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
