import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import RequireAuth from "./components/RequireAuth.jsx";
import NavLayout from "./components/NavLayout.jsx";
import ViewLoader from "./components/ViewLoader.jsx";
import { PlayerProvider } from "./player/PlayerContext.jsx";

// Las vistas se cargan bajo demanda: NavLayout muestra el loader mientras tanto,
// sin desmontar el reproductor.
const Login = lazy(() => import("./pages/Login.jsx"));
const Register = lazy(() => import("./pages/Register.jsx"));
const Welcome = lazy(() => import("./pages/Welcome.jsx"));
const Albums = lazy(() => import("./pages/Albums.jsx"));
const Playlist = lazy(() => import("./pages/Playlist.jsx"));
const Settings = lazy(() => import("./pages/Settings.jsx")); // Lanyard usa Three.js.
const ComingSoon = lazy(() => import("./pages/ComingSoon.jsx")); // 404 general

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <Suspense fallback={<ViewLoader label="Cargando acceso" fullscreen />}>
            <Login />
          </Suspense>
        }
      />
      <Route
        path="/register"
        element={
          <Suspense fallback={<ViewLoader label="Cargando registro" fullscreen />}>
            <Register />
          </Suspense>
        }
      />

      {/* El resto de la app solo se alcanza después del login */}
      <Route element={<RequireAuth />}>
        {/* El proveedor vive por encima de las rutas: el audio no se desmonta al navegar. */}
        <Route
          element={
            <PlayerProvider>
              <NavLayout />
            </PlayerProvider>
          }
        >
          <Route path="/" element={<Welcome />} />
          <Route path="/albums" element={<Albums />} />
          {/* Las pestañas de la lista (favoritos) viven en la misma vista. */}
          <Route path="/playlist/:section?" element={<Playlist />} />
          {/* Las secciones de ajustes viven en la misma vista: las aún no
              implementadas muestran un 404 sin sacar al usuario de /settings. */}
          <Route path="/settings/:section?" element={<Settings />} />

          {/* 404 general */}
          <Route
            path="*"
            element={
              <ComingSoon
                title="Página no encontrada"
                subtitle="La vista que buscas no existe (aún)."
              />
            }
          />
        </Route>
      </Route>
    </Routes>
  );
}
