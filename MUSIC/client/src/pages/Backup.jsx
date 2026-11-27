// client/src/pages/Backup.jsx
// Respaldo de música: álbum, lista completa, selección o favoritos;
// exporta el audio original en ZIP o la ficha de canciones en PDF.
import { useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  DatabaseBackupIcon,
  Download04Icon,
  FavouriteIcon,
  Layers01Icon,
  MusicNote01Icon,
  TextFontIcon,
} from "@hugeicons/core-free-icons";
import Stepper, { Step } from "../components/Stepper.jsx";
import ViewLoader from "../components/ViewLoader.jsx";
import { useTracks } from "../hooks/useTracks.js";
import { exportAudioZip, exportTrackPdf } from "../backup.js";
import "../styles/backup.css";

const SCOPES = [
  { id: "album", label: "Por álbum", detail: "Elige un álbum de tu lista", icon: Layers01Icon },
  { id: "lista", label: "Lista completa", detail: "Todas tus canciones", icon: MusicNote01Icon },
  { id: "seleccion", label: "Por selección", detail: "Marca las canciones", icon: DatabaseBackupIcon },
  { id: "me-gusta", label: "Por me gusta", detail: "Solo tus favoritas", icon: FavouriteIcon },
];

const SCOPE_LABEL = {
  album: "Por álbum",
  lista: "Lista completa",
  seleccion: "Por selección",
  "me-gusta": "Me gusta",
};

const formatSize = bytes => {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
};

export default function Backup() {
  const { tracks, loading, error: loadError } = useTracks();
  const [step, setStep] = useState(1);
  const [scope, setScope] = useState("lista");
  const [album, setAlbum] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [format, setFormat] = useState("zip");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const albums = useMemo(
    () =>
      [...new Set(tracks.map(track => track.album).filter(name => name && name !== "—"))].sort((a, b) =>
        a.localeCompare(b, "es", { sensitivity: "base" })
      ),
    [tracks]
  );

  const chosen = useMemo(() => {
    if (scope === "album") return album ? tracks.filter(track => track.album === album) : [];
    if (scope === "seleccion") return tracks.filter(track => selected.has(track.id));
    if (scope === "me-gusta") return tracks.filter(track => track.favorite);
    return tracks;
  }, [tracks, scope, album, selected]);

  const totalBytes = chosen.reduce((sum, track) => sum + (Number(track.size) || 0), 0);
  const selectionReady = scope === "album" ? Boolean(album) : scope === "seleccion" ? selected.size > 0 : true;

  const toggle = id => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const restart = () => {
    setDone("");
    setError("");
    setBusy(false);
    setProgress("");
    setStep(1);
  };

  const handleExport = async () => {
    setBusy(true);
    setError("");
    try {
      if (format === "zip") {
        await exportAudioZip(chosen, {
          scope,
          onProgress: (current, total, percent) =>
            setProgress(
              percent === undefined ? `Descargando ${current} de ${total}` : `Comprimiendo ${Math.round(percent)}%`
            ),
        });
      } else {
        exportTrackPdf(chosen, { scope, label: SCOPE_LABEL[scope] });
      }
      setDone(`${chosen.length} canción(es) exportadas en ${format === "zip" ? "ZIP" : "PDF"}.`);
      setStep(4);
    } catch (failure) {
      setError(failure?.message || "No se pudo generar el respaldo.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  };

  if (loading) return <ViewLoader label="Cargando tu música" compact />;

  return (
    <section className="backup" aria-label="Respaldo de música">
      <header className="backup__head">
        <p className="backup__eyebrow">Ajustes</p>
        <h2 className="backup__title">Respaldo de música</h2>
        <p className="backup__intro">
          Elige qué quieres guardar y Exporta el audio en su formato original dentro de un ZIP, o genera un PDF con
          toda la información de las canciones.
        </p>
      </header>

      {loadError ? <p className="backup__error" role="alert">{loadError}</p> : null}

      <Stepper
        step={step}
        onStepChange={setStep}
        onFinalStepCompleted={handleExport}
        backButtonText="Atrás"
        nextButtonText="Continuar"
        completeButtonText="Descargar"
        nextButtonProps={{ disabled: busy || (step === 1 && !selectionReady) }}
        backButtonProps={{ disabled: busy }}
        indicator="numbers"
        transition="slide"
        width={720}
        radius={20}
        frame
        completedContent={
          <div className="backup__done">
            <HugeiconsIcon icon={DatabaseBackupIcon} size={30} strokeWidth={1.6} />
            <h3>Respaldo listo</h3>
            <p>{done}</p>
            <button type="button" className="backup__restart" onClick={restart}>
              Hacer otro respaldo
            </button>
          </div>
        }
      >
        <Step title="Alcance">
          <h3 className="backup__step-title">¿Qué quieres respaldar?</h3>
          <div className="backup__options">
            {SCOPES.map(item => (
              <button
                key={item.id}
                type="button"
                className={`backup__option${scope === item.id ? " backup__option--active" : ""}`}
                aria-pressed={scope === item.id}
                onClick={() => setScope(item.id)}
              >
                <HugeiconsIcon icon={item.icon} size={20} strokeWidth={1.7} />
                <span>
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </span>
              </button>
            ))}
          </div>

          {scope === "album" ? (
            <label className="backup__field">
              <span>Álbum</span>
              <select value={album} onChange={event => setAlbum(event.target.value)}>
                <option value="">Selecciona un álbum</option>
                {albums.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
          ) : null}

          {scope === "seleccion" ? (
            <div className="backup__selection">
              <p className="backup__selection-head">
                {selected.size ? `${selected.size} seleccionada(s)` : "Marca las canciones a incluir"}
              </p>
              <div className="backup__selection-list">
                {tracks.map(track => (
                  <label key={track.id} className="backup__check">
                    <input
                      type="checkbox"
                      checked={selected.has(track.id)}
                      onChange={() => toggle(track.id)}
                    />
                    <span>{track.title}</span>
                    <small>{track.artist}</small>
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </Step>

        <Step title="Formato">
          <h3 className="backup__step-title">¿Cómo quieres exportarlo?</h3>
          <div className="backup__formats">
            <button
              type="button"
              className={`backup__format${format === "zip" ? " backup__format--active" : ""}`}
              aria-pressed={format === "zip"}
              onClick={() => setFormat("zip")}
            >
              <HugeiconsIcon icon={Download04Icon} size={22} strokeWidth={1.7} />
              <strong>Audio original (.zip)</strong>
              <small>Los archivos completos, sin convertir, en su formato actual.</small>
            </button>
            <button
              type="button"
              className={`backup__format${format === "pdf" ? " backup__format--active" : ""}`}
              aria-pressed={format === "pdf"}
              onClick={() => setFormat("pdf")}
            >
              <HugeiconsIcon icon={TextFontIcon} size={22} strokeWidth={1.7} />
              <strong>Informe (.pdf)</strong>
              <small>Título, artista, álbum, duración, archivo, tamaño y favorito.</small>
            </button>
          </div>
        </Step>

        <Step title="Resumen">
          <h3 className="backup__step-title">Confirma el respaldo</h3>
          <dl className="backup__summary">
            <div><dt>Alcance</dt><dd>{SCOPE_LABEL[scope]}</dd></div>
            {scope === "album" ? <div><dt>Álbum</dt><dd>{album || "—"}</dd></div> : null}
            <div><dt>Canciones</dt><dd>{chosen.length}</dd></div>
            <div><dt>Tamaño aprox.</dt><dd>{formatSize(totalBytes)}</dd></div>
            <div><dt>Formato</dt><dd>{format === "zip" ? "ZIP (audio original)" : "PDF (informe)"}</dd></div>
          </dl>
          {busy ? <p className="backup__progress" role="status">{progress || "Preparando el respaldo…"}</p> : null}
          {error ? <p className="backup__error" role="alert">{error}</p> : null}
          <p className="backup__hint">
            Los archivos se generan en tu navegador; nada se sube a otro servicio.
          </p>
        </Step>
      </Stepper>
    </section>
  );
}
