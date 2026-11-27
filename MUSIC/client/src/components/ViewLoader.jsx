// client/src/components/ViewLoader.jsx
// Contenedor visual del loader: centra la celosía y la adapta al color de ListenU.
import LatticeLoader from "./LatticeLoader.jsx";
import "./ViewLoader.css";

export default function ViewLoader({ label = "Cargando", fullscreen = false, compact = false }) {
  const classes = ["view-loader", fullscreen && "view-loader--fullscreen", compact && "view-loader--compact"]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} aria-busy="true">
      <LatticeLoader
        status="working"
        label={label}
        pattern="orbit"
        grid={3}
        shape="square"
        color="var(--amber-flame)"
        doneColor="#22c55e"
        errorColor="#ef4444"
        cellSize={6}
        gap={2}
        fontSize={14}
        step={90}
        idleOpacity={0.15}
        glow
        showTimer
      />
    </div>
  );
}
