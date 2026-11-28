// client/src/pages/Register.jsx
// Registro en dos pasos: datos de cuenta y, después, el nombre de usuario.
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserIcon, EyeIcon, EyeOffIcon } from "@hugeicons/core-free-icons";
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
        <form className="register-form" onSubmit={handleSubmit}>
          <p className="register-form__title">Registro</p>
          <p className="register-form__message">
            {step === 1
              ? "Crea tu cuenta y accede a tu universo sonoro."
              : "Un último paso: elige cómo te verán dentro de ListenU."}
          </p>

          {step === 1 ? (
            <>
              <div className="register-form__flex">
                <label className="register-form__label">
                  <input
                    className="register-form__input"
                    type="text"
                    placeholder=" "
                    value={firstName}
                    onChange={event => {
                      setFirstName(event.target.value);
                      setError("");
                    }}
                    autoComplete="given-name"
                    autoFocus
                    required
                  />
                  <span>Nombre</span>
                </label>

                <label className="register-form__label">
                  <input
                    className="register-form__input"
                    type="text"
                    placeholder=" "
                    value={lastName}
                    onChange={event => {
                      setLastName(event.target.value);
                      setError("");
                    }}
                    autoComplete="family-name"
                    required
                  />
                  <span>Apellido</span>
                </label>
              </div>

              <label className="register-form__label">
                <input
                  className="register-form__input"
                  type="email"
                  placeholder=" "
                  value={email}
                  onChange={event => {
                    setEmail(event.target.value);
                    setError("");
                  }}
                  autoComplete="email"
                  required
                />
                <span>Correo electrónico</span>
              </label>

              <label className="register-form__label">
                <input
                  className="register-form__input"
                  type={showPassword ? "text" : "password"}
                  placeholder=" "
                  value={password}
                  onChange={event => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  autoComplete="new-password"
                  required
                />
                <span>Contraseña</span>
                <button
                  type="button"
                  className="register-form__toggle"
                  onClick={() => setShowPassword(value => !value)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                >
                  <HugeiconsIcon
                    icon={showPassword ? EyeOffIcon : EyeIcon}
                    size={17}
                    strokeWidth={1.7}
                  />
                </button>
              </label>

              <label className="register-form__label">
                <input
                  className="register-form__input register-form__input--with-toggle"
                  type={showPassword ? "text" : "password"}
                  placeholder=" "
                  value={confirmPassword}
                  onChange={event => {
                    setConfirmPassword(event.target.value);
                    setError("");
                  }}
                  autoComplete="new-password"
                  required
                />
                <span>Confirmar contraseña</span>
              </label>

              {error && (
                <p className="register-form__error" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className="register-form__submit">
                Continuar
              </button>

              <p className="register-form__signin">
                ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
              </p>
            </>
          ) : (
            <>
              <p className="register-form__step">Paso 2 de 2</p>

              <label className="register-form__label">
                <input
                  className="register-form__input"
                  type="text"
                  placeholder=" "
                  value={username}
                  onChange={event => {
                    setUsername(event.target.value);
                    setError("");
                  }}
                  autoComplete="username"
                  autoFocus
                  required
                />
                <span>Username</span>
                <HugeiconsIcon
                  className="register-form__field-icon"
                  icon={UserIcon}
                  size={17}
                  strokeWidth={1.7}
                />
              </label>

              <p className="register-form__hint">
                Así te verán dentro de ListenU. Podrás entrar con este usuario o
                con tu correo.
              </p>

              {error && (
                <p className="register-form__error" role="alert">
                  {error}
                </p>
              )}

              <div className="register-form__actions">
                <button
                  type="button"
                  className="register-form__back"
                  onClick={() => {
                    setStep(1);
                    setError("");
                  }}
                >
                  Volver
                </button>
                <button
                  type="submit"
                  className="register-form__submit"
                  disabled={submitting}
                >
                  {submitting ? "Creando cuenta…" : "Crear cuenta"}
                </button>
              </div>

              <p className="register-form__signin">
                ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
              </p>
            </>
          )}
        </form>
      </section>
    </div>
  );
}
