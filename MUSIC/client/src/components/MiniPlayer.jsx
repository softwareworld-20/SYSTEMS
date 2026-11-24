// client/src/components/MiniPlayer.jsx
// Reproductor flotante en segundo plano: avisa de qué suena aunque cambies de vista.
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  MinusIcon,
  MusicNote01Icon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  PreviousIcon,
} from "@hugeicons/core-free-icons";
import { usePlayer } from "../player/PlayerContext.jsx";
import { formatDuration } from "../media.js";
import "./MiniPlayer.css";

const EQ_BARS = [0, 1, 2, 3];

export default function MiniPlayer() {
  const {
    activeTrack: track,
    drawerOpen,
    playing,
    currentTime,
    total,
    openDrawer,
    togglePlay,
    playPrevious,
    playNext,
    seekTo,
    stop,
    previousTrack,
    nextTrack,
  } = usePlayer();
  const [collapsed, setCollapsed] = useState(false);

  if (!track || drawerOpen) return null;

  const progress = total > 0 ? Math.min((currentTime / total) * 100, 100) : 0;

  const onSeek = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !total) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    seekTo(ratio * total);
  };

  return (
    <div
      className={`mini-player${collapsed ? " mini-player--collapsed" : ""}${
        playing ? " mini-player--playing" : ""
      }`}
      role="region"
      aria-label="Reproductor en segundo plano"
    >
      <button
        type="button"
        className="mini-player__avatar"
        onClick={openDrawer}
        aria-label="Abrir reproductor"
      >
        {track.cover ? (
          <img src={track.cover} alt="" />
        ) : (
          <HugeiconsIcon icon={MusicNote01Icon} size={28} strokeWidth={1.5} />
        )}
      </button>

      <button
        type="button"
        className="mini-player__collapse"
        onClick={() => setCollapsed(value => !value)}
        aria-label={collapsed ? "Expandir reproductor flotante" : "Contraer reproductor flotante"}
        aria-expanded={!collapsed}
      >
        <HugeiconsIcon icon={collapsed ? PlusIcon : MinusIcon} size={14} strokeWidth={2} />
      </button>

      <div className="mini-player__bar">
        <button
          type="button"
          className="mini-player__equalizer"
          onClick={openDrawer}
          aria-label="Abrir reproductor"
        >
          {EQ_BARS.map(bar => (
            <span
              key={bar}
              className="mini-player__eq-bar"
              style={{ animationDelay: `${bar * -0.18}s` }}
            />
          ))}
        </button>

        <button type="button" className="mini-player__info" onClick={openDrawer}>
          <span className="mini-player__title">{track.title}</span>
          <span className="mini-player__artist">{track.artist}</span>
        </button>

        {!collapsed ? (
          <div className="mini-player__actions">
            <button
              type="button"
              className="mini-player__action"
              onClick={playPrevious}
              disabled={!previousTrack}
              aria-label="Canción anterior"
            >
              <HugeiconsIcon icon={PreviousIcon} size={16} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="mini-player__action mini-player__action--play"
              onClick={togglePlay}
              aria-label={playing ? "Pausar" : "Reproducir"}
            >
              <HugeiconsIcon
                icon={playing ? PauseIcon : PlayIcon}
                size={16}
                strokeWidth={2}
              />
            </button>
            <button
              type="button"
              className="mini-player__action"
              onClick={playNext}
              disabled={!nextTrack}
              aria-label="Canción siguiente"
            >
              <HugeiconsIcon icon={NextIcon} size={16} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="mini-player__action mini-player__action--stop"
              onClick={stop}
              aria-label="Detener reproducción"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
            </button>
          </div>
        ) : null}
      </div>

      {!collapsed ? (
        <div
          className="mini-player__progress"
          role="slider"
          aria-label="Progreso de la canción"
          aria-valuemin={0}
          aria-valuemax={Math.round(total) || 0}
          aria-valuenow={Math.round(currentTime)}
          aria-valuetext={`${formatDuration(currentTime)} de ${formatDuration(total)}`}
          tabIndex={0}
          onClick={onSeek}
          onKeyDown={event => {
            if (!total) return;
            if (event.key === "ArrowRight") {
              event.preventDefault();
              seekTo(Math.min(total, currentTime + 5));
            }
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              seekTo(Math.max(0, currentTime - 5));
            }
          }}
        >
          <span className="mini-player__progress-fill" style={{ width: `${progress}%` }} />
        </div>
      ) : null}
    </div>
  );
}
