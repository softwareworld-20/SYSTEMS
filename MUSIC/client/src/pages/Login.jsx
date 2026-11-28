// client/src/pages/Login.jsx
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  UserIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
} from "@hugeicons/core-free-icons";
import DarkVeil from "../components/DarkVeil.jsx";
import MaskedAvatars from "../components/MaskedAvatars.jsx";
import { VEIL_PROPS } from "../components/veilProps.js";
import { listAccounts } from "../api/accounts.js";
import { readQuickAccounts, rememberQuickAccount } from "../quickAccounts.js";
import "../styles/login.css";
import { isAuthenticated, signIn } from "../auth.js";

export default function Login() {
  const navigate = useNavigate();
  const passwordRef = useRef(null);
  const [accounts, setAccounts] = useState(readQuickAccounts);
  const [selected, setSelected] = useState(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    listAccounts()
      .then(found => {
        if (!alive) return;
        setAccounts(found.length ? found : readQuickAccounts());
      })
      .catch(() => {
        // Sin API seguimos mostrando la cache local (si la hay).
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (selected) passwordRef.current?.focus();
  }, [selected]);

  if (isAuthenticated()) return <Navigate to="/" replace />;

  const selectAccount = account => {
    // MaskedAvatars usa `name` para el texto del anillo; conservamos también
    // `username` para que el login reciba el identificador real de la cuenta.
    const chosen = {
      ...account,
      username: account.username ?? account.name,
      name: account.name ?? account.username,
    };
    setSelected(chosen);
    setUsername(chosen.username);
    setPassword("");
    setError("");
  };

  const clearAccount = () => {
    setSelected(null);
    setUsername("");
    setPassword("");
    setError("");
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (submitting) return;

    const login = username.trim();
    if (!login || !password) {
      setError(login ? "Escribe tu contraseña." : "Elige una cuenta o escribe tu usuario.");
      return;
    }

    setSubmitting(true);
    setError("");
    const result = await signIn(login, password);
    setSubmitting(false);

    if (result.ok) {
      rememberQuickAccount({
        id: result.user?.id ?? selected?.id,
        username: result.user?.username ?? username,
      });
      navigate("/", { replace: true });
    } else {
      setError(result.error || "Usuario o contraseña incorrectos.");
    }
  };

  return (
    <div className="login">
      <div className="login__visual" aria-hidden="true">
        <DarkVeil {...VEIL_PROPS} />
      </div>

      <section className="login__panel">
        <div className="login__card">
          <p className="login__kicker">ListenU · OWN VIBES</p>
          <h1 className="login__title">Iniciar sesión</h1>
          <p className="login__subtitle">Entra a tu universo sonoro.</p>

          {accounts.length > 0 ? (
            <div className="login__accounts">
              <p className="login__accounts-title">Accesos rápidos</p>
              {selected ? (
                <div className="login__selected">
                  <span className="login__selected-avatar">
                    {selected.avatar ? (
                      <img src={selected.avatar} alt="" />
                    ) : (
                      <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.7} />
                    )}
                  </span>
                  <span className="login__selected-name">
                    {selected.username ?? selected.name}
                  </span>
                  <button
                    type="button"
                    className="login__change"
                    onClick={clearAccount}
                  >
                    Usar otro usuario
                  </button>
                </div>
              ) : (
                <>
                  <MaskedAvatars
                    avatars={accounts.map(account => ({
                      ...account,
                      name: account.username,
                    }))}
                    selectedId={selected?.id}
                    onSelect={selectAccount}
                    size={62}
                    column={34}
                    movement={0.6}
                  />
                  <p className="login__accounts-hint">
                    Elige una cuenta y solo escribe tu contraseña.
                  </p>
                </>
              )}
            </div>
          ) : null}

          <form className="login__form" onSubmit={handleSubmit}>
            {!selected ? (
              <label className="login__field">
                <span>Usuario</span>
                <span className="login__input">
                  <HugeiconsIcon icon={UserIcon} size={18} strokeWidth={1.7} />
                  <input
                    type="text"
                    value={username}
                    onChange={e => {
                      setUsername(e.target.value);
                      setError("");
                    }}
                    placeholder="Tu usuario"
                    autoComplete="username"
                    autoFocus
                    required
                  />
                </span>
              </label>
            ) : null}

            <label className="login__field">
              <span>Contraseña</span>
              <span className="login__input">
                <HugeiconsIcon icon={LockIcon} size={18} strokeWidth={1.7} />
                <input
                  ref={passwordRef}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Tu contraseña"
                  autoComplete="current-password"
                  autoFocus={Boolean(selected)}
                  required
                />
                <button
                  type="button"
                  className="login__toggle"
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

            {error && (
              <p className="login__error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="login__submit" disabled={submitting}>
              {submitting ? "Entrando…" : "Entrar"}
            </button>
          </form>

          <p className="login__register">
            ¿Aún no tienes cuenta? <Link to="/register">Regístrate</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
