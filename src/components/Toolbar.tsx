interface ToolbarProps {
  hasImage: boolean;
  eyedropperActive: boolean;
  onOpenFile: (file: File) => void;
  onExport: (format: "png" | "jpeg" | "gb7") => void;
  onToggleEyedropper: () => void;
  onOpenLevels: () => void;
  onOpenResize: () => void;
  onOpenFilter: () => void;
}

export function Toolbar({
  hasImage,
  eyedropperActive,
  onOpenFile,
  onExport,
  onToggleEyedropper,
  onOpenLevels,
  onOpenResize,
  onOpenFilter,
}: ToolbarProps) {
  return (
    <header className="toolbar">
      <label className="file-button">
        Открыть
        <input
          type="file"
          accept=".png,.jpg,.jpeg,.gb7,image/png,image/jpeg"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              onOpenFile(file);
            }
            event.target.value = "";
          }}
        />
      </label>

      <div className="toolbar-group">
        <button type="button" disabled={!hasImage} onClick={() => onExport("png")}>
          PNG
        </button>
        <button type="button" disabled={!hasImage} onClick={() => onExport("jpeg")}>
          JPEG
        </button>
        <button type="button" disabled={!hasImage} onClick={() => onExport("gb7")}>
          GB7
        </button>
      </div>

      <div className="toolbar-group">
        <button
          type="button"
          disabled={!hasImage}
          className={eyedropperActive ? "active" : ""}
          onClick={onToggleEyedropper}
        >
          Пипетка
        </button>
        <button type="button" disabled={!hasImage} onClick={onOpenLevels}>
          Уровни
        </button>
        <button type="button" disabled={!hasImage} onClick={onOpenResize}>
          Размер
        </button>
        <button type="button" disabled={!hasImage} onClick={onOpenFilter}>
          Фильтр
        </button>
      </div>
    </header>
  );
}
