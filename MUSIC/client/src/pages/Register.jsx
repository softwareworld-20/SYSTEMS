// client/src/pages/Register.jsx
// Registro en dos pasos con la misma dinámica visual que /login.
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  UserIcon,
  MailIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
} from "@hugeicons/core-free-icons";
import DarkVeil from "../components/DarkVeil.jsx";
import { VEIL_PROPS } from "../components/veilProps.js";
import { isAuthenticated, signUp } from "../auth.js";
import { rememberQuickAccount } from "../quickAccounts.js";
import "../styles/register.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated()) return <Navigate to="/" replace />;

  const handleSubmit = async event => {
    event.preventDefault();
    if (submitting) return;
    setError("");

    if (step === 1) {
      if (!firstName.trim() || !lastName.trim()) {
        setError("Escribe tu nombre y apellido.");
        return;
      }
      if (!EMAIL_RE.test(email.trim())) {
        setError("Introduce un correo electrónico válido.");
        return;
      }
      if (password.length < 6 || password.length > 200) {
        setError("La contraseña debe tener entre 6 y 200 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Las contraseñas no coinciden.");
        return;
      }
      setStep(2);
      return;
    }

    const cleanUsername = username.trim();
    if (
      cleanUsername.length < 3 ||
      cleanUsername.length > 80 ||
      /\s/.test(cleanUsername) ||
      cleanUsername.includes("@")
    ) {
      setError("El usuario debe tener entre 3 y 80 caracteres, sin espacios ni @.");
      return;
    }

    setSubmitting(true);
    const result = await signUp({
      firstName,
      lastName,
      email,
      password,
      confirmPassword,
      username: cleanUsername,
    });
    setSubmitting(false);

    if (result.ok) {
      rememberQuickAccount({
        id: result.user?.id,
        username: result.user?.username ?? cleanUsername,
      });
      navigate("/", { replace: true });
    } else {
      setError(result.error || "No se pudo crear la cuenta.");
    }
  };

  return (
    <div className="register">
      <div className="register__visual" aria-hidden="true">
        <DarkVeil {...VEIL_PROPS} />
      </div>

      <section className="register__panel">
        <div className="register__card">
          <p className="register__kicker">ListenU · OWN VIBES</p>
          <h1 className="register__title">Crear cuenta</h1>
          <p className="register__subtitle">
            {step === 1
              ? "Regístrate y entra a tu universo sonoro."
              : "Un último paso: elige cómo te verán dentro de ListenU."}
          </p>

          <form className="register__form" onSubmit={handleSubmit}>
            {step === 1 ? (
              <>
                <label className="register__field">
                  <span>Nombre</span>
                  <span className="register__input">
                    <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.7} />
                    <input
                      type="text"
                      value={firstName}
                      onChange={event => {
                        setFirstName(event.target.value);
                        setError("");
                      }}
                      placeholder="Tu nombre"
                      autoComplete="given-name"
                      autoFocus
                      required
                    />
                  </span>
                </label>

                <label className="register__field">
                  <span>Apellido</span>
                  <span className="register__input">
                    <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.7} />
                    <input
                      type="text"
                      value={lastName}
                      onChange={event => {
                        setLastName(event.target.value);
                        setError("");
                      }}
                      placeholder="Tu apellido"
                      autoComplete="family-name"
                      required
                    />
                  </span>
                </label>

                <label className="register__field">
                  <span>Correo electrónico</span>
                  <span className="register__input">
                    <HugeiconsIcon icon={MailIcon} size={18} strokeWidth={1.7} />
                    <input
                      type="email"
                      value={email}
                      onChange={event => {
                        setEmail(event.target.value);
                        setError("");
                      }}
                      placeholder="tucorreo@ejemplo.com"
                      autoComplete="email"
                      required
                    />
                  </span>
                </label>

                <label className="register__field">
                  <span>Contraseña</span>
                  <span className="register__input">
                    <HugeiconsIcon icon={LockIcon} size={18} strokeWidth={1.7} />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={event => {
                        setPassword(event.target.value);
                        setError("");
                      }}
                      placeholder="Mínimo 6 caracteres"
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="register__toggle"
                      onClick={() => setShowPassword(value => !value)}
                      aria-label={
                        showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                      }
                    >
                      <HugeiconsIcon
                        icon={showPassword ? EyeOffIcon : EyeIcon}
                        size={18}
                        strokeWidth={1.7}
                      />
                    </button>
                  </span>
                </label>

                <label className="register__field">
                  <span>Confirmar contraseña</span>
                  <span className="register__input">
                    <HugeiconsIcon icon={LockIcon} size={18} strokeWidth={1.7} />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={event => {
                        setConfirmPassword(event.target.value);
                        setError("");
                      }}
                      placeholder="Repite tu contraseña"
                      autoComplete="new-password"
                      required
                    />
                  </span>
                </label>

                {error && (
                  <p className="register__error" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" className="register__submit">
                  Continuar
                </button>
              </>
            ) : (
              <>
                <p className="register__step">Paso 2 de 2</p>

                <label className="register__field">
                  <span>Username</span>
                  <span className="register__input">
                    <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.7} />
                    <input
                      type="text"
                      value={username}
                      onChange={event => {
                        setUsername(event.target.value);
                        setError("");
                      }}
                      placeholder="Tu nombre de usuario"
                      autoComplete="username"
                      autoFocus
                      required
                    />
                  </span>
                </label>

                <p className="register__hint">
                  Así te verán dentro de ListenU. Podrás entrar con este usuario o
                  con tu correo.
                </p>

                {error && (
                  <p className="register__error" role="alert">
                    {error}
                  </p>
                )}

                <div className="register__actions">
                  <button
                    type="button"
                    className="register__back"
                    onClick={() => {
                      setStep(1);
                      setError("");
                    }}
                  >
                    Volver
                  </button>
                  <button
                    type="submit"
                    className="register__submit"
                    disabled={submitting}
                  >
                    {submitting ? "Creando cuenta…" : "Crear cuenta"}
                  </button>
                </div>
              </>
            )}
          </form>

          <p className="register__login">
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
