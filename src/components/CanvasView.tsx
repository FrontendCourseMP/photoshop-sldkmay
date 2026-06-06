import type { RefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import type { ChannelVisibility } from "../lib/channels";
import { createDisplayImageData } from "../lib/channels";
import type { ColorMode } from "../lib/imageState";

interface CanvasViewProps {
  imageData: ImageData | null;
  colorMode: ColorMode;
  gb7HasMask: boolean;
  visibility: ChannelVisibility;
  scale: number;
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !displayData) {
      return;
    }
    canvas.width = displayData.width;
    canvas.height = displayData.height;
    const context = canvas.getContext("2d");
    context?.putImageData(displayData, 0, 0);
  }, [displayData]);

  return (
    <main className="workspace" ref={workspaceRef}>
      {!imageData ? (
        <div className="empty-state">Откройте PNG, JPEG или GB7</div>
      ) : (
        <canvas
          ref={canvasRef}
          className={`image-canvas ${eyedropperActive ? "picking" : ""}`}
          style={{
            width: `${imageData.width * scale}px`,
            height: `${imageData.height * scale}px`,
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
