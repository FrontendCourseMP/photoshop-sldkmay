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
        <h2>Channels</h2>
        {!imageData ? (
          <p className="muted">No image loaded.</p>
        ) : (
          <div className="channel-list">
            {channels.map((channel) => (
              <button
                type="button"
                key={channel.id}
                className={`channel-item ${visibility[channel.id] ? "enabled" : "disabled"}`}
                onClick={() => onToggle(channel.id)}
              >
                <img src={thumbnails.get(channel.id)} alt={`${channel.label} channel`} />
                <span>{channel.label}</span>
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="panel-section">
        <h2>Info</h2>
        {imageData ? (
          <dl className="info-list">
            <div>
              <dt>Width</dt>
              <dd>{imageData.width}px</dd>
            </div>
            <div>
              <dt>Height</dt>
              <dd>{imageData.height}px</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{gb7HasMask ? "GB7 mask" : colorMode}</dd>
            </div>
          </dl>
        ) : (
          <p className="muted">Image metadata appears here.</p>
        )}
      </section>
    </aside>
  );
}
