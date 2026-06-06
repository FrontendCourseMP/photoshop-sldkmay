import { useMemo } from "react";
import type { ChannelVisibility } from "../lib/channels";
import { getChannelsForImage, makeChannelThumbnail } from "../lib/channels";
import type { ColorMode } from "../lib/imageState";

interface ChannelPanelProps {
  imageData: ImageData | null;
  colorMode: ColorMode;
  gb7HasMask: boolean;
  visibility: ChannelVisibility;
  onToggle: (channel: keyof ChannelVisibility) => void;
}

function colorModeText(mode: ColorMode): string {
  if (mode === "grayscale") {
    return "градации серого";
  }
  if (mode === "grayscale-alpha") {
    return "серый + альфа";
  }
  if (mode === "rgb") {
    return "RGB";
  }
  return "RGBA";
}

export function ChannelPanel({
  imageData,
  colorMode,
  gb7HasMask,
  visibility,
  onToggle,
}: ChannelPanelProps) {
  const channels = useMemo(
    () => getChannelsForImage(colorMode, gb7HasMask),
    [colorMode, gb7HasMask],
  );

  const thumbnails = useMemo(() => {
    if (!imageData) {
      return new Map<string, string>();
    }
    return new Map(channels.map((channel) => [channel.id, makeChannelThumbnail(imageData, channel.id)]));
  }, [imageData, channels]);

  return (
    <aside className="side-panel">
      <section className="panel-section">
        <h2>Каналы</h2>
        {!imageData ? (
          <p className="muted">Изображение не загружено.</p>
        ) : (
          <div className="channel-list">
            {channels.map((channel) => (
              <button
                type="button"
                key={channel.id}
                className={`channel-item ${visibility[channel.id] ? "enabled" : "disabled"}`}
                onClick={() => onToggle(channel.id)}
              >
                <img src={thumbnails.get(channel.id)} alt={`Канал ${channel.label}`} />
                <span>{channel.label}</span>
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="panel-section">
        <h2>Информация</h2>
        {imageData ? (
          <dl className="info-list">
            <div>
              <dt>Ширина</dt>
              <dd>{imageData.width}px</dd>
            </div>
            <div>
              <dt>Высота</dt>
              <dd>{imageData.height}px</dd>
            </div>
            <div>
              <dt>Тип</dt>
              <dd>{gb7HasMask ? "GB7 маска" : colorModeText(colorMode)}</dd>
            </div>
          </dl>
        ) : (
          <p className="muted">Метаданные появятся здесь.</p>
        )}
      </section>
    </aside>
  );
}
