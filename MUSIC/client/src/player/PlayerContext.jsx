// client/src/player/PlayerContext.jsx
// reproduce de forma global: el <audio> vive aquí y sobrevive a los cambios de ruta.
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { fetchTrackAudio } from "../api/tracks.js";

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const [activeTrack, setActiveTrack] = useState(null);
  const [queue, setQueue] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [src, setSrc] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);

  const audioRef = useRef(null);
  const urlRef = useRef(null);
  const shouldPlayRef = useRef(false);

  const activeId = activeTrack?.id ?? null;
  const queueIndex = queue.findIndex(item => item.id === activeId);
  const previousTrack = queueIndex > 0 ? queue[queueIndex - 1] : null;
  const nextTrack = queueIndex >= 0 ? queue[queueIndex + 1] ?? null : null;

  // Carga el audio de la pista activa. El object URL se revoca al cambiar de pista.
  useEffect(() => {
    if (!activeTrack) return undefined;

    let cancelled = false;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }

    setLoading(true);
    setError("");
    setSrc(null);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(Number.isFinite(activeTrack.duration) ? activeTrack.duration : 0);

    fetchTrackAudio(activeTrack.id)
      .then(blob => {
        if (cancelled) return;
        if (!blob || !blob.size) {
          setError("El audio de esta canción no está disponible.");
          setLoading(false);
          return;
        }
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setSrc(url);
        setLoading(false);
      })
      .catch(failure => {
        if (cancelled) return;
        setError(failure?.message || "No se pudo cargar el audio.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTrack?.id]);

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    if (shouldPlayRef.current) {
      audio.play().catch(() => {
        setError("El navegador bloqueó la reproducción automática. Pulsa reproducir para continuar.");
      });
    }
  }, [src]);

  const playTrack = (track, tracksQueue) => {
    if (!track) return;
    if (Array.isArray(tracksQueue)) setQueue(tracksQueue);
    if (track.id !== activeId) {
      shouldPlayRef.current = true;
      setActiveTrack(track);
    }
    setDrawerOpen(true);
    setError("");
  };

  const selectTrack = id => {
    const found = queue.find(item => item.id === id);
    if (!found || found.id === activeId) return;
    shouldPlayRef.current = true;
    setActiveTrack(found);
    setError("");
  };

  const playPrevious = () => previousTrack && selectTrack(previousTrack.id);
  const playNext = () => nextTrack && selectTrack(nextTrack.id);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    if (audio.paused) {
      shouldPlayRef.current = true;
      setError("");
      audio.play().catch(() => setError("El navegador bloqueó la reproducción."));
    } else {
      shouldPlayRef.current = false;
      audio.pause();
    }
  };

  const seekTo = seconds => {
    const next = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    if (audioRef.current) audioRef.current.currentTime = next;
    setCurrentTime(next);
  };

  const skip = seconds => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;
    const next = Math.min(Math.max(audio.currentTime + seconds, 0), max || Infinity);
    audio.currentTime = next;
    setCurrentTime(next);
  };

  const setVolume = value => setVolumeState(Math.min(1, Math.max(0, Number(value) || 0)));

  const handleEnded = () => {
    if (nextTrack) {
      shouldPlayRef.current = true;
      setActiveTrack(nextTrack);
      return;
    }
    shouldPlayRef.current = false;
    const audio = audioRef.current;
    if (audio) audio.currentTime = 0;
    setCurrentTime(0);
    setPlaying(false);
  };

  const stop = () => {
    shouldPlayRef.current = false;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setActiveTrack(null);
    setSrc(null);
    setDrawerOpen(false);
    setPlaying(false);
    setCurrentTime(0);
    setLoading(false);
    setError("");
  };

  const closeDrawer = () => setDrawerOpen(false);
  const openDrawer = () => setDrawerOpen(true);

  const value = useMemo(
    () => ({
      audioRef,
      activeTrack,
      activeId,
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
      duration,
      total: duration || activeTrack?.duration || 0,
      volume,
      playTrack,
      selectTrack,
      playPrevious,
      playNext,
      togglePlay,
      seekTo,
      skip,
      setVolume,
      stop,
      closeDrawer,
      openDrawer,
      handleEnded,
      setPlaying,
      setCurrentTime,
      setDuration,
      setError,
    }),
    [
      activeTrack,
      activeId,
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
      duration,
      volume,
    ],
  );

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        src={src ?? undefined}
        preload="metadata"
        hidden
        onLoadedMetadata={event => {
          const audio = event.currentTarget;
          if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
        }}
        onTimeUpdate={event => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => {
          setPlaying(true);
          setError("");
        }}
        onPause={() => setPlaying(false)}
        onEnded={handleEnded}
        onError={() => {
          if (src) setError("Este formato de audio no es compatible con este navegador.");
        }}
      />
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error("usePlayer debe usarse dentro de <PlayerProvider>.");
  return context;
}
