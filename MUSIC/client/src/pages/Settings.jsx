// client/src/pages/Settings.jsx
import { lazy, Suspense, useEffect, useId, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Analytics01Icon,
  DatabaseBackupIcon,
  ImageIcon,
  PaintBoardIcon,
  PaletteIcon,
  PencilEdit02Icon,
  RefreshIcon,
  Upload04Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import BranchedMenu from "../components/BranchedMenu.jsx";
import Lanyard from "../components/Lanyard.jsx";
import EditProfileModal from "../components/EditProfileModal.jsx";
import ComingSoon from "./ComingSoon.jsx";
import { currentUser, updateSession } from "../auth.js";
import ViewLoader from "../components/ViewLoader.jsx";
import "../styles/settings.css";

// El respaldo trae jsPDF/JSZip: se carga solo al abrir esa sección.
const Backup = lazy(() => import("./Backup.jsx"));

// Secciones del menú lateral. Las que todavía no están implementadas
// (Respaldo, Estadísticas y Personalización) muestran un 404 por ahora.
const SETTINGS_MENU = [
  {
    label: "Cuenta",
    children: [
      { value: "perfil", label: "Perfil", icon: UserIcon },
      { value: "respaldo", label: "Respaldo", icon: DatabaseBackupIcon },
      { value: "estadisticas", label: "Estadísticas", icon: Analytics01Icon },
    ],
  },
  {
    label: "Apariencia",
    children: [{ value: "personalizacion", label: "Personalización", icon: PaintBoardIcon }],
  },
];

const STORAGE_KEY = "listen-u:lanyard-settings";
const MAX_IMAGE_BYTES = 600_000;

const DEFAULTS = {
  frontImage: "/lanyard/card-front.svg",
  backImage: "/lanyard/card-back.svg",
  strapImage: "/lanyard/band.svg",
  imageFit: "cover",
  orientation: "portrait",
  finish: "glossy",
  cardColor: "#ffffff",
  cornerRadius: 0.3,
  size: 0.6,
  anchor: "center",
  strapLength: 0.5,
  strapColor: "#1d1d1d",
  strapWidth: 0.65,
  metal: "silver",
  gravity: 1,
  damping: 0.5,
  elasticity: 0.5,
  breeze: 0.5,
  interactive: true,
  intro: true,
};

const SELECTS = {
  imageFit: [
    ["cover", "Cubrir"],
    ["contain", "Ajustar"],
  ],
  orientation: [
    ["portrait", "Vertical"],
    ["landscape", "Horizontal"],
  ],
  finish: [
    ["glossy", "Brillante"],
    ["matte", "Mate"],
    ["holographic", "Holográfico"],
    ["metallic", "Metálico"],
  ],
  anchor: [
    ["left", "Izquierda"],
    ["center", "Centro"],
    ["right", "Derecha"],
  ],
  metal: [
    ["silver", "Plata"],
    ["gold", "Oro"],
    ["graphite", "Grafito"],
  ],
};

const RANGES = {
  cornerRadius: [0, 1, 0.01],
  size: [0.15, 0.9, 0.01],
  strapLength: [0, 1, 0.01],
  strapWidth: [0.4, 2, 0.01],
  gravity: [0, 3, 0.05],
  damping: [0, 1, 0.01],
  elasticity: [0, 1, 0.01],
  breeze: [0, 1, 0.01],
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const saved = JSON.parse(raw);
    return saved && typeof saved === "object" ? { ...DEFAULTS, ...saved } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Elige un archivo de imagen."));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error("La imagen es demasiado grande (máximo 600 KB)."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}

function SelectField({ label, name, value, onChange }) {
  const id = useId();
  return (
    <div className="setting-field">
      <label className="setting-field__label" htmlFor={id}>{label}</label>
      <select
        id={id}
        className="setting-field__select"
        value={value}
        onChange={event => onChange(name, event.target.value)}
      >
        {SELECTS[name].map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </div>
  );
}

function RangeField({ label, name, value, onChange }) {
  const id = useId();
  const [min, max, step] = RANGES[name];
  const percent = ((Number(value) - min) / (max - min)) * 100;
  return (
    <div className="setting-field">
      <label className="setting-field__label" htmlFor={id}>
        {label}
        <span className="setting-field__value">{Number(value).toFixed(2)}</span>
      </label>
      <input
        id={id}
        className="setting-field__range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ "--range-progress": `${percent}%` }}
        onChange={event => onChange(name, Number(event.target.value))}
      />
    </div>
  );
}

function ColorField({ label, name, value, onChange }) {
  const id = useId();
  return (
    <div className="setting-field setting-field--color">
      <label className="setting-field__label" htmlFor={id}>{label}</label>
      <span className="setting-field__color">
        <input
          id={id}
          type="color"
          value={value}
          onChange={event => onChange(name, event.target.value)}
        />
        <span>{value}</span>
      </span>
    </div>
  );
}

function ImageField({ label, name, value, onChange, onFile, onError }) {
  const id = useId();
  return (
    <div className="setting-image">
      <span className="setting-image__label">{label}</span>
      <div className="setting-image__body">
        <span className="setting-image__thumb">
          {value ? <img src={value} alt="" /> : <HugeiconsIcon icon={ImageIcon} size={18} />}
        </span>
        <span className="setting-image__info">
          <label className="setting-image__pick" htmlFor={id}>
            <HugeiconsIcon icon={Upload04Icon} size={14} strokeWidth={1.8} />
            Elegir imagen
          </label>
          <span className="setting-image__name">
            {value.startsWith("data:") ? "Imagen cargada" : value.split("/").pop()}
          </span>
        </span>
        <input
          id={id}
          className="setting-image__input"
          type="file"
          accept="image/*"
          onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onFile(name, file);
          }}
        />
      </div>
      <button
        type="button"
        className="setting-image__reset"
        onClick={() => {
          onError("");
          onChange(name, DEFAULTS[name]);
        }}
      >
        Usar la de ejemplo
      </button>
    </div>
  );
}

export default function Settings() {
  const { section } = useParams();
  const navigate = useNavigate();
  const activeSection = section && section !== "perfil" ? section : "perfil";
  const isProfile = activeSection === "perfil";

  const [settings, setSettings] = useState(loadSettings);
  const [error, setError] = useState("");
  const [storageWarning, setStorageWarning] = useState(false);
  const [profile, setProfile] = useState(() => currentUser());
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");
  const username = profile?.username || "SamuelS";
  const avatar = profile?.avatar ?? null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  }, [settings]);

  const update = (name, value) => setSettings(prev => ({ ...prev, [name]: value }));

  const handleFile = async (name, file) => {
    try {
      const dataUrl = await readImage(file);
      setError("");
      update(name, dataUrl);
    } catch (err) {
      setError(err.message);
    }
  };

  const reset = () => {
    setError("");
    setSettings(DEFAULTS);
  };

  const handleProfileSaved = ({ token, user }) => {
    updateSession(token, user);
    setProfile(user);
    setProfileNotice("Perfil actualizado.");
    setProfileOpen(false);
  };

  return (
    <div className="settings">
      <aside className="settings__sidebar" aria-label="Menú de ajustes">
        <header className="settings__sidebar-head">
          <p className="settings__eyebrow">ListenU</p>
          <h1 className="settings__title">Ajustes</h1>
        </header>

        <nav className="settings__nav" aria-label="Secciones de ajustes">
          <p className="settings__nav-caption">Secciones</p>
          <BranchedMenu
            key={activeSection}
            items={SETTINGS_MENU}
            defaultOpen={[0, 1]}
            defaultActive={activeSection}
            onSelect={value => navigate(value === "perfil" ? "/settings" : `/settings/${value}`)}
            color="#ffffff"
            accentColor="#ffb300"
            lineColor="rgba(255, 255, 255, 0.2)"
            width={240}
            rowHeight={36}
            indent={40}
            trunk={14}
            radius={10}
            lineWidth={1.5}
            fontSize={14}
            drawDuration={400}
            foldDuration={300}
          />
        </nav>

        <div className="settings__profile">
          <div className="settings__profile-head">
            <span className="settings__profile-avatar">
              {avatar ? <img src={avatar} alt={`Avatar de ${username}`} /> : (
                <HugeiconsIcon icon={UserIcon} size={22} strokeWidth={1.7} />
              )}
            </span>
            <button
              type="button"
              className="settings__profile-edit"
              onClick={() => {
                setProfileNotice("");
                setProfileOpen(true);
              }}
            >
              <HugeiconsIcon icon={PencilEdit02Icon} size={14} strokeWidth={1.8} />
              Editar perfil
            </button>
          </div>
          <p className="settings__profile-name">{username}</p>
          <p className="settings__profile-status">Sesión activa</p>
          {profileNotice ? (
            <p className="settings__profile-notice" role="status">{profileNotice}</p>
          ) : null}
          <dl className="settings__profile-meta">
            <div>
              <dt>Identificador</dt>
              <dd>{profile?.id ? String(profile.id).slice(0, 8) : "—"}</dd>
            </div>
            <div>
              <dt>Credencial</dt>
              <dd>{settings.orientation === "portrait" ? "Vertical" : "Horizontal"}</dd>
            </div>
          </dl>
        </div>

        <p className="settings__sidebar-foot">
          El perfil se guarda en tu cuenta; la credencial se guarda en este navegador.
        </p>
      </aside>

      {isProfile ? (
        <section className="settings__workspace" aria-label="Perfil y personalización de la credencial">
          <header className="settings__workspace-head">
            <div>
              <p className="settings__eyebrow">Vista previa</p>
              <h2 className="settings__heading">Tu credencial ListenU</h2>
            </div>
            <button type="button" className="settings__reset" onClick={reset}>
              <HugeiconsIcon icon={RefreshIcon} size={15} strokeWidth={1.8} />
              Restablecer
            </button>
          </header>

          <div className="settings__stage">
            <Lanyard {...settings} />
            <p className="settings__hint">Arrastra la tarjeta para moverla o haz clic para girarla.</p>
          </div>

          <section className="settings__panel">
            <header className="settings__panel-head">
              <span className="settings__panel-icon" aria-hidden="true">
                <HugeiconsIcon icon={PaletteIcon} size={18} strokeWidth={1.8} />
              </span>
              <div>
                <h3 className="settings__panel-title">Personalización</h3>
                <p className="settings__panel-subtitle">Imágenes, orientación y acabado de la credencial.</p>
              </div>
            </header>

            {error && <p className="settings__error" role="alert">{error}</p>}
            {storageWarning && (
              <p className="settings__error" role="alert">
                No se pudieron guardar los cambios: las imágenes ocupan demasiado espacio.
              </p>
            )}

            <div className="settings__grid">
              <div className="settings__group settings__group--images">
                <h4 className="settings__group-title">Imágenes</h4>
                <div className="settings__group-body">
                  <ImageField
                    label="Imagen frontal"
                    name="frontImage"
                    value={settings.frontImage}
                    onChange={update}
                    onFile={handleFile}
                    onError={setError}
                  />
                  <ImageField
                    label="Imagen trasera"
                    name="backImage"
                    value={settings.backImage}
                    onChange={update}
                    onFile={handleFile}
                    onError={setError}
                  />
                  <ImageField
                    label="Imagen de la banda"
                    name="strapImage"
                    value={settings.strapImage}
                    onChange={update}
                    onFile={handleFile}
                    onError={setError}
                  />
                </div>
              </div>

              <div className="settings__group">
                <h4 className="settings__group-title">Forma y acabado</h4>
                <div className="settings__group-body settings__group-body--fields">
                  <SelectField label="Orientación" name="orientation" value={settings.orientation} onChange={update} />
                  <SelectField label="Ajuste de imagen" name="imageFit" value={settings.imageFit} onChange={update} />
                  <SelectField label="Acabado" name="finish" value={settings.finish} onChange={update} />
                  <ColorField label="Color de la tarjeta" name="cardColor" value={settings.cardColor} onChange={update} />
                </div>
              </div>
            </div>

            <details className="settings__advanced">
              <summary>Ajustes avanzados</summary>
              <div className="settings__grid settings__grid--advanced">
                <div className="settings__group">
                  <h4 className="settings__group-title">Tarjeta y banda</h4>
                  <div className="settings__group-body settings__group-body--fields">
                    <RangeField label="Esquinas" name="cornerRadius" value={settings.cornerRadius} onChange={update} />
                    <RangeField label="Tamaño" name="size" value={settings.size} onChange={update} />
                    <SelectField label="Anclaje" name="anchor" value={settings.anchor} onChange={update} />
                    <RangeField label="Largo de la banda" name="strapLength" value={settings.strapLength} onChange={update} />
                    <ColorField label="Color de la banda" name="strapColor" value={settings.strapColor} onChange={update} />
                    <RangeField label="Ancho de la banda" name="strapWidth" value={settings.strapWidth} onChange={update} />
                    <SelectField label="Metal" name="metal" value={settings.metal} onChange={update} />
                  </div>
                </div>
                <div className="settings__group">
                  <h4 className="settings__group-title">Movimiento</h4>
                  <div className="settings__group-body settings__group-body--fields">
                    <RangeField label="Gravedad" name="gravity" value={settings.gravity} onChange={update} />
                    <RangeField label="Amortiguación" name="damping" value={settings.damping} onChange={update} />
                    <RangeField label="Elasticidad" name="elasticity" value={settings.elasticity} onChange={update} />
                    <RangeField label="Brisa" name="breeze" value={settings.breeze} onChange={update} />
                    <label className="settings__check">
                      <input
                        type="checkbox"
                        checked={settings.interactive}
                        onChange={event => update("interactive", event.target.checked)}
                      />
                      Permitir arrastrar la tarjeta
                    </label>
                  </div>
                </div>
              </div>
            </details>
          </section>
        </section>
      ) : activeSection === "respaldo" ? (
        <Suspense fallback={<ViewLoader label="Cargando respaldo" compact />}>
          <Backup />
        </Suspense>
      ) : (
        <section className="settings__workspace settings__workspace--404" aria-label="Sección no encontrada">
          <ComingSoon
            title="Página no encontrada"
            subtitle="Esta sección de ajustes todavía no está disponible."
          />
        </section>
      )}

      <EditProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={profile}
        onSaved={handleProfileSaved}
      />
    </div>
  );
}
