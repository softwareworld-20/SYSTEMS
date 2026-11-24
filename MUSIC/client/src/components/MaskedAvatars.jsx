// client/src/components/MaskedAvatars.jsx
// Grupo de avatares enmascarados (VengeanceUI) adaptado a ListenU: sin Tailwind,
// iconos Hugeicons y animación con motion. Al pulsar un avatar se elige esa cuenta.
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserIcon } from "@hugeicons/core-free-icons";
import "./MaskedAvatars.css";

export default function MaskedAvatars({
  avatars = [],
  size = 70,
  border = 8,
  column = 40,
  movement = 0.72,
  ringed = true,
  blurOnRest = true,
  selectedId,
  onSelect,
  className = "",
}) {
  const [hovered, setHovered] = useState(null);
  const reduceMotion = useReducedMotion();

  if (!avatars.length) return null;

  const circle = (border * 2 + size) / 2;
  const radX = circle - column - border;
  const maskImage = `radial-gradient(${circle}px ${circle}px at ${radX}px 50%, transparent ${
    circle - 0.5
  }px, white ${circle}px)`;
  const baseOffset = -size * 1.5;
  const moveOffset = size * movement;

  return (
    <div
      className={`masked-avatars${className ? ` ${className}` : ""}`}
      style={{
        "--ma-size": `${size}px`,
        "--ma-overlap": `${size - column}px`,
      }}
      role="group"
      aria-label="Cuentas disponibles"
    >
      {avatars.map((person, index) => {
        const active = hovered === index || person.id === selectedId;
        const chars = Array.from(person.name ?? "");
        const radius = size / 2 + 6;
        const step = chars.length > 8 ? 9 : 13;

        const avatarStyle =
          index === 0 || active
            ? { maskImage: "none", WebkitMaskImage: "none" }
            : {
                maskImage,
                WebkitMaskImage: maskImage,
                maskSize: "100% 400%",
                WebkitMaskSize: "100% 400%",
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
                maskPosition:
                  hovered === index - 1
                    ? `0 ${baseOffset - moveOffset}px`
                    : `0 ${baseOffset}px`,
              };

        return (
          <motion.button
            key={person.id ?? `${person.name}-${index}`}
            type="button"
            className={`masked-avatars__item${active ? " is-active" : ""}`}
            style={{ zIndex: avatars.length - index }}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(index)}
            onBlur={() => setHovered(null)}
            onTouchStart={() => setHovered(index)}
            onClick={() => onSelect?.(person)}
            aria-label={`Entrar como ${person.name}`}
            aria-pressed={person.id === selectedId || undefined}
            animate={
              reduceMotion
                ? undefined
                : { y: active ? `-${Math.round(movement * 100)}%` : "0%", scale: active ? 1.06 : 1 }
            }
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            <span className="masked-avatars__avatar" style={avatarStyle}>
              {person.avatar ? (
                <img src={person.avatar} alt="" />
              ) : (
                <HugeiconsIcon icon={UserIcon} size={Math.round(size * 0.38)} strokeWidth={1.5} />
              )}
            </span>

            {ringed ? (
              <span
                className={`masked-avatars__ring${blurOnRest ? " masked-avatars__ring--blur" : ""}`}
                aria-hidden="true"
              >
                {chars.map((char, i) => {
                  const angle = (i - (chars.length - 1) / 2) * step;
                  return (
                    <span
                      key={i}
                      style={{
                        transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-${radius}px) rotate(${-angle}deg)`,
                      }}
                    >
                      {char}
                    </span>
                  );
                })}
              </span>
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
}
