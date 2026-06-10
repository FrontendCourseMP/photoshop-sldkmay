import { useCallback, useRef, useState } from "react";
import { CanvasView } from "./components/CanvasView";
import { ChannelPanel } from "./components/ChannelPanel";
import { FilterDialog } from "./components/FilterDialog";
import { LevelsDialog } from "./components/LevelsDialog";
import { ResizeDialog } from "./components/ResizeDialog";
import { StatusBar } from "./components/StatusBar";
import { Toolbar } from "./components/Toolbar";
import { downloadBlob, imageDataToBlob, loadRasterImage } from "./lib/canvas";
import { createDefaultChannelVisibility, type ChannelVisibility } from "./lib/channels";
import { encodeGb7, decodeGb7 } from "./lib/gb7";
import {
  clampScale,
  cloneImageData,
  colorDepthLabel,
  fitScaleToArea,
  makeAppImage,
  type AppImage,
  updateImageData,
} from "./lib/imageState";
import { rgbToLab } from "./lib/color";

export interface PickedPixel {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  lab: {
    l: number;
    a: number;
    b: number;
  };
}

function fileBaseName(name: string): string {
  return name.replace(/\.[^.]+$/, "") || "image";
}

function downloadName(name: string, extension: string): string {
  return `${fileBaseName(name)}.${extension}`;
}

export default function App() {
  const [image, setImage] = useState<AppImage | null>(null);
  const [previewImageData, setPreviewImageData] = useState<ImageData | null>(null);
  const [visibility, setVisibility] = useState<ChannelVisibility>(() => createDefaultChannelVisibility());
  const [scale, setScale] = useState(1);
  const [status, setStatus] = useState("Готово");
  const [eyedropperActive, setEyedropperActive] = useState(false);
  const [pickedPixel, setPickedPixel] = useState<PickedPixel | null>(null);
  const [levelsSource, setLevelsSource] = useState<ImageData | null>(null);
  const [resizeOpen, setResizeOpen] = useState(false);
  const [filterSource, setFilterSource] = useState<ImageData | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const currentData = image?.imageData ?? null;
  const displayData = previewImageData ?? currentData;

  const fitLoadedImage = (imageData: ImageData) => {
    const workspace = workspaceRef.current;
    const areaWidth = workspace?.clientWidth ?? Math.max(320, window.innerWidth - 340);
    const areaHeight = workspace?.clientHeight ?? Math.max(240, window.innerHeight - 110);
    setScale(fitScaleToArea(imageData.width, imageData.height, areaWidth, areaHeight, 50));
  };

  const openFile = async (file: File) => {
    try {
      setStatus(`Загрузка ${file.name}`);
      setPreviewImageData(null);
      setPickedPixel(null);
      const lowerName = file.name.toLowerCase();
      let nextImage: AppImage;

      if (lowerName.endsWith(".gb7")) {
        const decoded = decodeGb7(await file.arrayBuffer());
        nextImage = makeAppImage(
          file.name,
          decoded.imageData,
          decoded.hasMask ? "grayscale-alpha" : "grayscale",
          decoded.hasMask,
        );
      } else {
        const imageData = await loadRasterImage(file);
        nextImage = makeAppImage(file.name, imageData);
      }

      setImage(nextImage);
      setVisibility(createDefaultChannelVisibility());
      fitLoadedImage(nextImage.imageData);
      setStatus(`Загружено ${file.name}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Не удалось загрузить файл.");
    }
  };

  const exportImage = async (format: "png" | "jpeg" | "gb7") => {
    if (!image) {
      return;
    }

    try {
      if (format === "gb7") {
        downloadBlob(encodeGb7(image.imageData), downloadName(image.name, "gb7"));
      } else if (format === "png") {
        downloadBlob(await imageDataToBlob(image.imageData, "image/png"), downloadName(image.name, "png"));
      } else {
        downloadBlob(await imageDataToBlob(image.imageData, "image/jpeg"), downloadName(image.name, "jpg"));
      }
      setStatus(`Экспортировано ${format.toUpperCase()}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Ошибка экспорта.");
    }
  };

  const preview = useCallback((imageData: ImageData | null) => {
    setPreviewImageData(imageData);
  }, []);

  const applyEditedImage = (imageData: ImageData, message: string) => {
    setImage((current) => (current ? updateImageData(current, imageData) : current));
    setPreviewImageData(null);
    setPickedPixel(null);
    setStatus(message);
  };

  const pickPixel = (x: number, y: number, source: ImageData) => {
    const index = (y * source.width + x) * 4;
    const r = source.data[index];
    const g = source.data[index + 1];
    const b = source.data[index + 2];
    setPickedPixel({
      x,
      y,
      r,
      g,
      b,
      lab: rgbToLab(r, g, b),
    });
    setStatus(`Пиксель ${x}, ${y} выбран`);
  };

  return (
    <div className="app-shell">
      <Toolbar
        hasImage={Boolean(image)}
        eyedropperActive={eyedropperActive}
        onOpenFile={openFile}
        onExport={exportImage}
        onToggleEyedropper={() => setEyedropperActive((active) => !active)}
        onOpenLevels={() => currentData && setLevelsSource(cloneImageData(currentData))}
        onOpenResize={() => currentData && setResizeOpen(true)}
        onOpenFilter={() => currentData && setFilterSource(cloneImageData(currentData))}
      />

      <div className="main-layout">
        <CanvasView
          imageData={displayData}
          colorMode={image?.colorMode ?? "rgba"}
          gb7HasMask={image?.gb7HasMask ?? false}
          visibility={visibility}
          scale={scale}
          previewActive={previewImageData !== null}
          eyedropperActive={eyedropperActive}
          workspaceRef={workspaceRef}
          onPick={pickPixel}
        />
        <ChannelPanel
          imageData={currentData}
          colorMode={image?.colorMode ?? "rgba"}
          gb7HasMask={image?.gb7HasMask ?? false}
          visibility={visibility}
          onToggle={(channel) => setVisibility((current) => ({ ...current, [channel]: !current[channel] }))}
        />
      </div>

      <StatusBar
        width={image?.imageData.width}
        height={image?.imageData.height}
        colorDepth={image ? colorDepthLabel(image.colorMode, image.gb7HasMask) : undefined}
        scale={scale}
        status={status}
        pickedPixel={pickedPixel}
        onScaleChange={(value) => setScale(clampScale(Number.isFinite(value) ? value : 1))}
      />

      {levelsSource && (
        <LevelsDialog
          source={levelsSource}
          onPreview={preview}
          onCancel={() => setLevelsSource(null)}
          onApply={(imageData) => {
            setLevelsSource(null);
            applyEditedImage(imageData, "Уровни применены");
          }}
        />
      )}

      {resizeOpen && currentData && (
        <ResizeDialog
          source={currentData}
          onCancel={() => setResizeOpen(false)}
          onApply={(imageData) => {
            setResizeOpen(false);
            applyEditedImage(imageData, "Размер изменен");
          }}
        />
      )}

      {filterSource && image && (
        <FilterDialog
          source={filterSource}
          colorMode={image.colorMode}
          gb7HasMask={image.gb7HasMask}
          onPreview={preview}
          onCancel={() => setFilterSource(null)}
          onApply={(imageData) => {
            setFilterSource(null);
            applyEditedImage(imageData, "Фильтр применен");
          }}
        />
      )}
    </div>
  );
}
