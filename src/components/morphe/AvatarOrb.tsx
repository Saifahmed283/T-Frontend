import { useEffect, useId, useRef, useState } from "react";

/**
 * Morphe — a friendly robot/AI avatar.
 *
 * Clean, approachable robot face with expressive eyes that track cursor
 * and react to conversation state (idle, thinking, speaking).
 */
export function AvatarOrb({
  size = 64,
  tracking = true,
  pulse = true,
  thinking = false,
  speaking = false,
}: {
  size?: number;
  pulse?: boolean;
  tracking?: boolean;
  thinking?: boolean;
  speaking?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);
  const [tapped, setTapped] = useState(false);
  const uid = useId().replace(/:/g, "");

  // Eye expression based on state
  const eyeState = thinking ? "thinking" : speaking ? "speaking" : "idle";

  useEffect(() => {
    if (!tracking) return;
    const handle = (event: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const reach = 260;
      const strength = Math.max(0, 1 - Math.hypot(dx, dy) / reach);
      const max = size * 0.12;
      setGaze({
        x: Math.max(-max, Math.min(max, (dx / reach) * max * 6 * strength)),
        y: Math.max(-max, Math.min(max, (dy / reach) * max * 6 * strength)),
      });
    };
    window.addEventListener("mousemove", handle, { passive: true });
    return () => window.removeEventListener("mousemove", handle);
  }, [tracking, size]);

  const handleTap = () => {
    setTapped(true);
    setTimeout(() => setTapped(false), 400);
  };

  const stateClass = [
    "avatar-orb",
    hovered && "hovered",
    tapped && "tapped",
    pulse && (thinking ? "pulse-thinking" : speaking ? "pulse-speaking" : "pulse-idle"),
    thinking && "state-thinking",
    speaking && "state-speaking",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      ref={ref}
      className={stateClass}
      style={{ width: size, height: size }}
      aria-hidden="true"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleTap}
    >
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <defs>
          {/* Head gradient */}
          <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8E8E8" />
            <stop offset="100%" stopColor="#D0D0D0" />
          </linearGradient>
          <linearGradient id={`${uid}-head-speak`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF3E0" />
            <stop offset="100%" stopColor="#FFE0B2" />
          </linearGradient>
          <linearGradient id={`${uid}-head-think`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8F0FE" />
            <stop offset="100%" stopColor="#D0E0F8" />
          </linearGradient>

          {/* Eye gradients */}
          <radialGradient id={`${uid}-eye-white`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F0F0F0" />
          </radialGradient>
          <radialGradient id={`${uid}-iris-idle`} cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#4A90E2" />
            <stop offset="60%" stopColor="#2E6BCE" />
            <stop offset="100%" stopColor="#1A4A8C" />
          </radialGradient>
          <radialGradient id={`${uid}-iris-thinking`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5A623" />
            <stop offset="60%" stopColor="#E0901A" />
            <stop offset="100%" stopColor="#B87414" />
          </radialGradient>
          <radialGradient id={`${uid}-iris-speaking`} cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#7ED321" />
            <stop offset="60%" stopColor="#5CB81A" />
            <stop offset="100%" stopColor="#3E8E14" />
          </radialGradient>

          {/* Pupil */}
          <radialGradient id={`${uid}-pupil`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1A1A2E" />
            <stop offset="100%" stopColor="#0D0D1A" />
          </radialGradient>

          {/* Glint */}
          <radialGradient id={`${uid}-glint`} cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          {/* Ear/antenna gradient */}
          <linearGradient id={`${uid}-ear`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#C0C0C0" />
            <stop offset="100%" stopColor="#A0A0A0" />
          </linearGradient>

          {/* Glow for speaking */}
          <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7ED321" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#7ED321" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-glow-think`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5A623" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer glow when speaking/thinking */}
        <circle
          className="robot-glow"
          cx="50"
          cy="50"
          r="48"
          fill={speaking ? `url(#${uid}-glow)` : thinking ? `url(#${uid}-glow-think)` : "none"}
        />

        {/* Head - rounded rectangle */}
        <rect
          className="robot-head"
          x="12"
          y="10"
          width="76"
          height="78"
          rx="24"
          ry="24"
          fill={speaking ? `url(#${uid}-head-speak)` : thinking ? `url(#${uid}-head-think)` : `url(#${uid}-head)`}
          stroke="#B0B0B0"
          strokeWidth="1.5"
        />

        {/* Ears / antennas */}
        <rect
          className="robot-ear"
          x="4"
          y="28"
          width="8"
          height="28"
          rx="4"
          fill="url(#${uid}-ear)"
          stroke="#B0B0B0"
          strokeWidth="1"
        />
        <rect
          className="robot-ear"
          x="88"
          y="28"
          width="8"
          height="28"
          rx="4"
          fill="url(#${uid}-ear)"
          stroke="#B0B0B0"
          strokeWidth="1"
        />

        {/* Ear lights */}
        <circle
          className="ear-light"
          cx="8"
          cy="34"
          r="3"
          fill={speaking ? "#7ED321" : thinking ? "#F5A623" : "#4A90E2"}
        />
        <circle
          className="ear-light"
          cx="92"
          cy="34"
          r="3"
          fill={speaking ? "#7ED321" : thinking ? "#F5A623" : "#4A90E2"}
        />

        {/* Eyes container - tracks gaze */}
        <g
          className="robot-eyes"
          style={{ transform: `translate(${gaze.x}px, ${gaze.y}px)` }}
        >
          {/* Left eye white */}
          <ellipse
            className="eye-white"
            cx="35"
            cy="50"
            rx="14"
            ry="16"
            fill="url(#${uid}-eye-white)"
          />
          {/* Left iris */}
          <ellipse
            className={`eye-iris iris-${eyeState}`}
            cx="35"
            cy="50"
            rx="7"
            ry="8"
            fill={eyeState === "thinking" ? `url(#${uid}-iris-thinking)` : eyeState === "speaking" ? `url(#${uid}-iris-speaking)` : `url(#${uid}-iris-idle)`}
          />
          {/* Left pupil */}
          <ellipse
            className="eye-pupil"
            cx="35"
            cy="50"
            rx={eyeState === "thinking" ? "2.5" : eyeState === "speaking" ? "4" : "3"}
            ry={eyeState === "thinking" ? "3" : eyeState === "speaking" ? "4.5" : "3.5"}
            fill="url(#${uid}-pupil)"
          />
          {/* Left glint */}
          <ellipse
            className="eye-glint"
            cx="32"
            cy="47"
            rx="1.5"
            ry="1.5"
            fill="url(#${uid}-glint)"
            opacity={speaking ? "1" : "0.9"}
          />

          {/* Right eye white */}
          <ellipse
            className="eye-white"
            cx="65"
            cy="50"
            rx="14"
            ry="16"
            fill="url(#${uid}-eye-white)"
          />
          {/* Right iris */}
          <ellipse
            className={`eye-iris iris-${eyeState}`}
            cx="65"
            cy="50"
            rx="7"
            ry="8"
            fill={eyeState === "thinking" ? `url(#${uid}-iris-thinking)` : eyeState === "speaking" ? `url(#${uid}-iris-speaking)` : `url(#${uid}-iris-idle)`}
          />
          {/* Right pupil */}
          <ellipse
            className="eye-pupil"
            cx="65"
            cy="50"
            rx={eyeState === "thinking" ? "2.5" : eyeState === "speaking" ? "4" : "3"}
            ry={eyeState === "thinking" ? "3" : eyeState === "speaking" ? "4.5" : "3.5"}
            fill="url(#${uid}-pupil)"
          />
          {/* Right glint */}
          <ellipse
            className="eye-glint"
            cx="62"
            cy="47"
            rx="1.5"
            ry="1.5"
            fill="url(#${uid}-glint)"
            opacity={speaking ? "1" : "0.9"}
          />
        </g>

        {/* Mouth - simple line that changes with state */}
        <g className="robot-mouth">
          <path
            className="mouth-path"
            d={speaking
              ? "M35 72 Q50 80 65 72"  // smile when speaking
              : thinking
              ? "M40 74 Q50 72 60 74"  // slight frown/concentration when thinking
              : "M40 74 Q50 75 60 74"}  // neutral line
            fill="none"
            stroke="#4A4A4A"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Cheek blush when speaking */}
        {speaking && (
          <>
            <ellipse className="cheek-blush" cx="22" cy="62" rx="6" ry="4" fill="#FFB3B3" opacity="0.6" />
            <ellipse className="cheek-blush" cx="78" cy="62" rx="6" ry="4" fill="#FFB3B3" opacity="0.6" />
          </>
        )}

      </svg>
      <style>{`
        .avatar-orb {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.2s cubic-bezier(.34,1.56,.64,1);
        }
        .avatar-orb.hovered {
          transform: scale(1.06);
        }
        .avatar-orb.tapped {
          animation: tap-bounce 0.4s cubic-bezier(.34,1.56,.64,1);
        }
        @keyframes tap-bounce {
          0% { transform: scale(1); }
          30% { transform: scale(1.18); }
          50% { transform: scale(0.92); }
          70% { transform: scale(1.08); }
          100% { transform: scale(1); }
        }

        /* ---- HEAD ---- */
        .robot-head {
          transition: fill 0.3s ease-out;
        }

        /* ---- EARS ---- */
        .robot-ear {
          transition: fill 0.3s ease-out;
        }
        .ear-light {
          transition: fill 0.3s ease-out;
        }

        /* ---- EYES ---- */
        .robot-eyes {
          transform-origin: 50px 50px;
          transition: transform 0.1s linear;
        }
        .eye-white {
          transition: fill 0.3s ease-out;
        }
        .eye-iris {
          transition: fill 0.3s ease-out, rx 0.2s ease-out, ry 0.2s ease-out;
          transform-origin: center;
        }
        .eye-pupil {
          transition: rx 0.15s ease-out, ry 0.15s ease-out;
          transform-origin: center;
        }
        .eye-glint {
          transition: opacity 0.2s ease-out;
        }

        /* ---- MOUTH ---- */
        .mouth-path {
          transition: d 0.3s ease-out;
        }

        /* ---- CHEEK BLUSH ---- */
        .cheek-blush {
          animation: cheek-pulse 1.5s ease-in-out infinite;
        }
        @keyframes cheek-pulse {
          0%, 100% { opacity: 0.4; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.1); }
        }

        /* ---- OUTER GLOW ---- */
        .robot-glow {
          transition: opacity 0.3s ease-out, fill 0.3s ease-out;
        }

        /* ========================================
           STATE: IDLE
           ======================================== */
        .avatar-orb.pulse-idle .ear-light {
          animation: ear-pulse 3s ease-in-out infinite;
        }
        .avatar-orb.pulse-idle .eye-iris {
          animation: iris-breathe 4s ease-in-out infinite;
        }
        .avatar-orb.pulse-idle .eye-pupil {
          animation: pupil-breathe 4s ease-in-out infinite;
        }
        .avatar-orb.pulse-idle .robot-glow {
          opacity: 0;
        }

        @keyframes ear-pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        @keyframes iris-breathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
        @keyframes pupil-breathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }

        /* ========================================
           STATE: THINKING
           ======================================== */
        .avatar-orb.state-thinking .eye-iris.iris-thinking {
          animation: iris-focus 1.5s ease-in-out infinite;
        }
        .avatar-orb.state-thinking .eye-pupil {
          animation: pupil-focus 1.5s ease-in-out infinite;
        }
        .avatar-orb.state-thinking .ear-light {
          animation: ear-pulse-think 1s ease-in-out infinite;
        }
        .avatar-orb.state-thinking .robot-glow {
          opacity: 1;
          animation: glow-pulse-think 2s ease-in-out infinite;
        }
        .avatar-orb.state-thinking .robot-head {
          animation: head-tilt 3s ease-in-out infinite;
          transform-origin: 50px 50px;
        }

        @keyframes iris-focus {
          0%, 100% { transform: scale(0.95); }
          50% { transform: scale(1); }
        }
        @keyframes pupil-focus {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(0.7); }
        }
        @keyframes ear-pulse-think {
          0%, 100% { opacity: 0.8; fill: #F5A623; }
          50% { opacity: 1; fill: #FFB840; }
        }
        @keyframes glow-pulse-think {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.8; }
        }
        @keyframes head-tilt {
          0%, 100% { transform: rotate(-1deg); }
          50% { transform: rotate(1deg); }
        }

        /* ========================================
           STATE: SPEAKING
           ======================================== */
        .avatar-orb.state-speaking .eye-iris.iris-speaking {
          animation: iris-speak 1s ease-in-out infinite;
        }
        .avatar-orb.state-speaking .eye-pupil {
          animation: pupil-speak 1s ease-in-out infinite;
        }
        .avatar-orb.state-speaking .ear-light {
          animation: ear-pulse-speak 0.8s ease-in-out infinite;
        }
        .avatar-orb.state-speaking .robot-glow {
          opacity: 1;
          animation: glow-pulse-speak 1.5s ease-in-out infinite;
        }
        .avatar-orb.state-speaking .mouth-path {
          animation: mouth-speak 0.3s ease-in-out infinite;
        }

        @keyframes iris-speak {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        @keyframes pupil-speak {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
        @keyframes ear-pulse-speak {
          0%, 100% { opacity: 0.7; fill: #7ED321; }
          50% { opacity: 1; fill: #A8E650; }
        }
        @keyframes glow-pulse-speak {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        @keyframes mouth-speak {
          0%, 100% { d: path("M35 72 Q50 80 65 72"); }
          50% { d: path("M38 72 Q50 78 62 72"); }
        }

        /* Reduce motion */
        @media (prefers-reduced-motion: reduce) {
          .avatar-orb * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </span>
  );
}