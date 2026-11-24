// client/src/components/EditProfileModal.jsx
// Modal de cuenta: avatar, usuario y contraseña. Se cierra con X, Cancelar o Escape.
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  LockIcon,
  Upload04Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { updateProfile } from "../api/profile.js";
import "./EditProfileModal.css";

const MAX_AVATAR_BYTES = 600_000;
const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!AVATAR_TYPES.includes(file.type)) {
      reject(new Error("Elige una imagen PNG, JPG, WEBP o GIF."));
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      reject(new Error("La imagen es demasiado grande (máximo 600 KB)."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}

export default function EditProfileModal({ open, onClose, user, onSaved }) {
  const titleId = useId();
  const avatarInputId = useId();
  const usernameId = useId();
  const currentPasswordId = useId();
  const passwordId = useId();
  const confirmId = useId();

  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState(null);
  const [avatarName, setAvatarName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUsername(user?.username ?? "");
    setAvatar(user?.avatar ?? null);
    setAvatarName("");
    setCurrentPassword("");
    setPassword("");
    setConfirm("");
    setError("");
    setSaving(false);
  }, [open, user]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = event => {
      if (event.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose, saving]);

  if (!open) return null;

  const handleAvatar = async event => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await readImage(file);
      setAvatar(dataUrl);
      setAvatarName(file.name);
      setError("");
    } catch (failure) {
      setError(failure.message);
    }
  };

  const handleSubmit = async event => {
    event.preventDefault();
    setError("");

    const patch = {};
    const cleanUsername = username.trim();
    if (cleanUsername !== (user?.username ?? "")) patch.username = cleanUsername;
    if (avatar !== (user?.avatar ?? null)) patch.avatar = avatar;

    if (password || confirm || currentPassword) {
      if (password !== confirm) {
        setError("La nueva contraseña y la confirmación no coinciden.");
        return;
      }
      if (!password) {
        setError("Escribe la nueva contraseña.");
        return;
      }
      if (!currentPassword) {
        setError("Introduce la contraseña actual para cambiarla.");
        return;
      }
      patch.password = password;
      patch.currentPassword = currentPassword;
    }

    if (Object.keys(patch).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      const result = await updateProfile(patch);
      onSaved(result);
    } catch (failure) {
      setError(failure?.message || "No se pudo guardar el perfil.");
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="profile-modal-backdrop">
      <div
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onPointerDown={event => event.stopPropagation()}
      >
        <header className="profile-modal__header">
          <div>
            <p className="profile-modal__eyebrow">Cuenta</p>
            <h2 className="profile-modal__title" id={titleId}>Editar perfil</h2>
          </div>
          <button
            type="button"
            className="profile-modal__close"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.8} />
          </button>
        </header>

        <form className="profile-modal__form" onSubmit={handleSubmit}>
          <section className="profile-modal__section">
            <h3 className="profile-modal__section-title">Foto de perfil</h3>
            <div className="profile-modal__avatar-row">
              <span className="profile-modal__avatar">
                {avatar ? (
                  <img src={avatar} alt="Vista previa del avatar" />
                ) : (
                  <HugeiconsIcon icon={UserIcon} size={26} strokeWidth={1.5} />
                )}
              </span>
              <div className="profile-modal__avatar-actions">
                <label className="profile-modal__pick" htmlFor={avatarInputId}>
                  <HugeiconsIcon icon={Upload04Icon} size={14} strokeWidth={1.8} />
                  Elegir imagen
                </label>
                <input
                  id={avatarInputId}
                  className="profile-modal__file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleAvatar}
                />
                <p className="profile-modal__hint">
                  {avatarName || "PNG, JPG, WEBP o GIF · máximo 600 KB"}
                </p>
                {avatar ? (
                  <button
                    type="button"
                    className="profile-modal__link"
                    onClick={() => {
                      setAvatar(null);
                      setAvatarName("");
                    }}
                  >
                    Quitar foto
                  </button>
                ) : null}
              </div>
            </div>
          </section>

          <section className="profile-modal__section">
            <h3 className="profile-modal__section-title">Nombre de usuario</h3>
            <label className="profile-modal__field">
              <span>Usuario</span>
              <span className="profile-modal__input-wrap">
                <HugeiconsIcon icon={UserIcon} size={16} strokeWidth={1.8} />
                <input
                  id={usernameId}
                  type="text"
                  value={username}
                  maxLength={80}
                  autoComplete="username"
                  onChange={event => setUsername(event.target.value)}
                />
              </span>
            </label>
          </section>

          <section className="profile-modal__section">
            <h3 className="profile-modal__section-title">Contraseña</h3>
            <p className="profile-modal__hint profile-modal__hint--block">
              Déjala vacía para conservar la actual.
            </p>
            <div className="profile-modal__fields">
              <label className="profile-modal__field">
                <span>Contraseña actual</span>
                <span className="profile-modal__input-wrap">
                  <HugeiconsIcon icon={LockIcon} size={16} strokeWidth={1.8} />
                  <input
                    id={currentPasswordId}
                    type="password"
                    value={currentPassword}
                    autoComplete="current-password"
                    onChange={event => setCurrentPassword(event.target.value)}
                  />
                </span>
              </label>
              <label className="profile-modal__field">
                <span>Nueva contraseña</span>
                <span className="profile-modal__input-wrap">
                  <HugeiconsIcon icon={LockIcon} size={16} strokeWidth={1.8} />
                  <input
                    id={passwordId}
                    type="password"
                    value={password}
                    autoComplete="new-password"
                    onChange={event => setPassword(event.target.value)}
                  />
                </span>
              </label>
              <label className="profile-modal__field">
                <span>Confirmar contraseña</span>
                <span className="profile-modal__input-wrap">
                  <HugeiconsIcon icon={LockIcon} size={16} strokeWidth={1.8} />
                  <input
                    id={confirmId}
                    type="password"
                    value={confirm}
                    autoComplete="new-password"
                    onChange={event => setConfirm(event.target.value)}
                  />
                </span>
              </label>
            </div>
          </section>

          {error ? (
            <p className="profile-modal__error" role="alert">{error}</p>
          ) : null}

          <footer className="profile-modal__footer">
            <button type="button" className="profile-modal__cancel" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="profile-modal__save" disabled={saving}>
              {saving ? "Guardando…" : "Guardar cambios"}
            </button>
          </footer>
        </form>
      </div>
    </div>,
    document.body,
  );
}
