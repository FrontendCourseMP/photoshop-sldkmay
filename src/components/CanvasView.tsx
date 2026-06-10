import type { RefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import type { ChannelVisibility } from "../lib/channels";
import { createDisplayImageData } from "../lib/channels";
import type { ColorMode } from "../lib/imageState";
import { resizeImageData } from "../lib/resize";

interface CanvasViewProps {
  imageData: ImageData | null;
  colorMode: ColorMode;
  gb7HasMask: boolean;
  visibility: ChannelVisibility;
  scale: number;
  previewActive: boolean;
  eyedropperActive: boolean;
  workspaceRef: RefObject<HTMLDivElement | null>;
  onPick: (x: number, y: number, imageData: ImageData) => void;
}

export function CanvasView({
  imageData,
  colorMode,
  gb7HasMask,
  visibility,
  scale,
  previewActive,
  eyedropperActive,
  workspaceRef,
  onPick,
}: CanvasViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayData = useMemo(() => {
    if (!imageData) {
      return null;
    }
    return createDisplayImageData(imageData, colorMode, gb7HasMask, visibility);
  }, [imageData, colorMode, gb7HasMask, visibility]);

  // Custom interpolation is used for the zoom slider on the committed image.
  // During a live tool preview we fall back to CSS scaling so the UI stays responsive.
  const useCssScale = previewActive || scale === 1;
  const renderData = useMemo(() => {
    if (!displayData) {
      return null;
    }
    if (useCssScale) {
      return displayData;
    }
    const width = Math.max(1, Math.round(displayData.width * scale));
    const height = Math.max(1, Math.round(displayData.height * scale));
    return resizeImageData(displayData, width, height, "bilinear");
  }, [displayData, scale, useCssScale]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !renderData) {
      return;
    }
    canvas.width = renderData.width;
    canvas.height = renderData.height;
    const context = canvas.getContext("2d");
    context?.putImageData(renderData, 0, 0);
  }, [renderData]);

  const cssScale = useCssScale ? scale : 1;

  return (
    <main className="workspace" ref={workspaceRef}>
      {!imageData || !renderData ? (
        <div className="empty-state">Откройте PNG, JPEG или GB7</div>
      ) : (
        <canvas
          ref={canvasRef}
          className={`image-canvas ${eyedropperActive ? "picking" : ""}`}
          style={{
            width: `${renderData.width * cssScale}px`,
            height: `${renderData.height * cssScale}px`,
          }}
          onClick={(event) => {
            if (!eyedropperActive || !imageData) {
              return;
            }
            const rect = event.currentTarget.getBoundingClientRect();
            const x = Math.floor(((event.clientX - rect.left) / rect.width) * imageData.width);
            const y = Math.floor(((event.clientY - rect.top) / rect.height) * imageData.height);
            if (x >= 0 && y >= 0 && x < imageData.width && y < imageData.height) {
              onPick(x, y, imageData);
            }
          }}
        />
      )}
    </main>
  );
}
