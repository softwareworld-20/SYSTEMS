// client/src/components/EqualizerBar.jsx
// Barra tipo ecualizador: se puede pulsar/arrastrar para cambiar el valor y soporta teclado.
import { useMemo, useRef } from "react";
import "./EqualizerBar.css";

const clamp01 = value => Math.min(1, Math.max(0, Number(value) || 0));

export default function EqualizerBar({
  value = 0,
  onChange,
  bars = 32,
  label = "Ecualizador",
  variant = "progress",
  live = false,
  disabled = false,
  className = "",
}) {
  const rootRef = useRef(null);
  const dragging = useRef(false);
  const fraction = clamp01(value);

  const heights = useMemo(
    () =>
      Array.from({ length: bars }, (_, index) => {
        if (variant === "volume") {
          const ramp = bars > 1 ? index / (bars - 1) : 1;
          return 0.24 + ramp * 0.76;
        }
        const wave =
          Math.sin(index * 1.9) * 0.45 +
          Math.sin(index * 0.73 + 1.1) * 0.35 +
          Math.sin(index * 3.1 + 2.2) * 0.2;
        return 0.3 + ((wave + 1) / 2) * 0.7;
      }),
    [bars, variant],
  );

  const activeCount = Math.round(fraction * bars);

  const setFromPointer = event => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return;
    onChange?.(clamp01((event.clientX - rect.left) / rect.width));
  };

  const onPointerDown = event => {
    if (disabled || event.button !== 0) return;
    dragging.current = true;
    rootRef.current?.setPointerCapture?.(event.pointerId);
    setFromPointer(event);
  };

  const onPointerMove = event => {
    if (dragging.current) setFromPointer(event);
  };

  const stopDragging = () => {
    dragging.current = false;
  };

  const onKeyDown = event => {
    if (disabled) return;
    const step = event.shiftKey ? 0.1 : 1 / bars;
    const keys = {
      ArrowRight: fraction + step,
      ArrowUp: fraction + step,
      ArrowLeft: fraction - step,
      ArrowDown: fraction - step,
      PageUp: fraction + 0.1,
      PageDown: fraction - 0.1,
      Home: 0,
      End: 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    onChange?.(clamp01(keys[event.key]));
  };

  const classes = [
    "equalizer",
    `equalizer--${variant}`,
    live && "equalizer--live",
    disabled && "equalizer--disabled",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={rootRef}
      className={classes}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fraction * 100)}
      aria-orientation="horizontal"
      aria-disabled={disabled || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onLostPointerCapture={stopDragging}
      onKeyDown={onKeyDown}
    >
      {heights.map((height, index) => (
        <span
          key={index}
          className={`equalizer__bar${index < activeCount ? " equalizer__bar--active" : ""}`}
          style={{ "--bar-height": height, "--bar-index": index }}
          aria-hidden="true"
        >
          <span className="equalizer__fill" />
        </span>
      ))}
    </div>
  );
}
