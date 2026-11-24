// client/src/components/Player.jsx
// Drawer lateral del reproductor. El audio y el estado viven en PlayerContext.
import { HugeiconsIcon } from "@hugeicons/react";
import {
  GoBackward10SecIcon,
  GoForward10SecIcon,
  MinusIcon,
  MusicNote01Icon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PreviousIcon,
  VolumeHighIcon,
  VolumeLowIcon,
} from "@hugeicons/core-free-icons";
import EqualizerBar from "./EqualizerBar.jsx";
import { usePlayer } from "../player/PlayerContext.jsx";
import { formatDuration } from "../media.js";
import "./Player.css";

export default function Player() {
  const {
    activeTrack: track,
    queue,
    queueIndex,
    previousTrack,
    nextTrack,
    drawerOpen,
    src,
    loading,
    error,
    playing,
    currentTime,
    total,
    volume,
    playPrevious,
    playNext,
    togglePlay,
    seekTo,
    skip,
    setVolume,
    closeDrawer,
  } = usePlayer();

  if (!drawerOpen || !track) return null;

  const disabled = !src || loading;
  const hasQueue = queue.length > 1;

  return (
    <aside className="player player--open" aria-label="Reproductor">
      <header className="player__header">
        <span className="player__kicker">Reproduciendo</span>
        {hasQueue && queueIndex >= 0 ? (
          <span className="player__queue-position">
            {queueIndex + 1} / {queue.length}
          </span>
        ) : null}
        <button
          type="button"
          className="player__close"
          onClick={closeDrawer}
          aria-label="Minimizar reproductor; la música seguirá sonando"
        >
          <HugeiconsIcon icon={MinusIcon} size={20} strokeWidth={1.8} />
        </button>
      </header>

      <div className="player__cover">
        {track.cover ? (
          <img src={track.cover} alt={`Carátula de ${track.title}`} />
        ) : (
          <HugeiconsIcon icon={MusicNote01Icon} size={64} strokeWidth={1.2} />
        )}
      </div>

      <div className="player__info">
        <h2 className="player__title">{track.title}</h2>
        <p className="player__artist">{track.artist}</p>
        {track.album && track.album !== "—" ? (
          <p className="player__album">{track.album}</p>
        ) : null}
      </div>

      {error ? (
        <p className="player__error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="player__status" role="status">
          Cargando audio…
        </p>
      ) : null}

      <div className="player__progress">
        <EqualizerBar
          className="player__equalizer"
          value={total ? Math.min(currentTime / total, 1) : 0}
          onChange={fraction => seekTo(fraction * total)}
          bars={40}
          label="Progreso de la canción"
          live={playing}
          disabled={!total}
        />
        <div className="player__times">
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(total)}</span>
        </div>
      </div>

      <div className="player__controls">
        {hasQueue ? (
          <button
            type="button"
            className="player__skip"
            onClick={playPrevious}
            disabled={!previousTrack}
            aria-label="Canción anterior"
          >
            <HugeiconsIcon icon={PreviousIcon} size={22} strokeWidth={1.8} />
          </button>
        ) : null}
        <button
          type="button"
          className="player__skip player__seek"
          onClick={() => skip(-10)}
          disabled={disabled}
          aria-label="Retroceder 10 segundos"
        >
          <HugeiconsIcon icon={GoBackward10SecIcon} size={22} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="player__toggle"
          onClick={togglePlay}
          disabled={disabled}
          aria-label={playing ? "Pausar" : "Reproducir"}
        >
          <HugeiconsIcon
            icon={playing ? PauseIcon : PlayIcon}
            size={28}
            strokeWidth={2}
          />
        </button>
        <button
          type="button"
          className="player__skip player__seek"
          onClick={() => skip(10)}
          disabled={disabled}
          aria-label="Avanzar 10 segundos"
        >
          <HugeiconsIcon icon={GoForward10SecIcon} size={22} strokeWidth={1.8} />
        </button>
        {hasQueue ? (
          <button
            type="button"
            className="player__skip"
            onClick={playNext}
            disabled={!nextTrack}
            aria-label="Canción siguiente"
          >
            <HugeiconsIcon icon={NextIcon} size={22} strokeWidth={1.8} />
          </button>
        ) : null}
      </div>

      <div className="player__volume">
        <div className="player__volume-head">
          <HugeiconsIcon icon={VolumeLowIcon} size={16} strokeWidth={1.8} />
          <span>Volumen</span>
          <span className="player__volume-value">{Math.round(volume * 100)}%</span>
          <HugeiconsIcon icon={VolumeHighIcon} size={16} strokeWidth={1.8} />
        </div>
        <EqualizerBar
          className="player__volume-equalizer"
          value={volume}
          onChange={setVolume}
          bars={24}
          label="Volumen"
          variant="volume"
        />
      </div>
    </aside>
  );
}
