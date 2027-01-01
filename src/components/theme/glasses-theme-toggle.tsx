"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { useTheme, type Theme } from "@/components/theme/theme-provider";

const EXPAND = 900;
const HOLD = 260;
const COLLAPSE = 760;

type TransitionStyle = CSSProperties & {
  "--gt-x": string;
  "--gt-y": string;
  "--gt-s": number;
  "--gt-w": string;
  "--gt-d": string;
  "--gt-in": string;
  "--gt-out": string;
};

interface Flight {
  target: Theme;
  style: TransitionStyle;
}

export interface GlassesThemeToggleProps {
  /** Supply another SVG or image to replace the sunglasses in both locations. */
  illustration?: ReactNode;
}

function Sunglasses() {
  const id = useId().replace(/:/g, "");
  const url = (name: string) => `url(#${name}${id})`;
  const lens =
    "M22 31 Q55 22 100 30 Q106 32 104 44 Q99 82 66 86 Q30 89 21 58 Q16 37 22 31Z";

  const half = (
    <>
      <path
        d="M13 34 Q4 31 3 42 L8 66"
        fill="none"
        stroke={url("frame")}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d={lens}
        transform="translate(0 3)"
        fill="none"
        stroke="#000"
        strokeWidth="11"
        strokeLinejoin="round"
      />
      <path
        d={lens}
        fill={url("lens")}
        fillOpacity={0.3}
        stroke={url("frame")}
        strokeWidth="10"
        strokeLinejoin="round"
      />
      <g clipPath={url("clip")}>
        <path d="M30 20 L55 20 L26 92 L8 92Z" fill={url("shine")} />
        <path d="M64 20 L71 20 L43 92 L37 92Z" fill="#fff" opacity=".12" />
        <path
          d="M45 80 Q78 82 97 55"
          fill="none"
          stroke="#7fb4ff"
          strokeWidth="3"
          opacity=".35"
        />
      </g>
      <path
        d="M18 29 Q52 17 103 26"
        fill="none"
        stroke="#d8dde6"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity=".85"
      />
      <path d={lens} fill="none" stroke="#8b929e" strokeWidth=".8" opacity=".7" />
      <circle cx="15" cy="34" r="2.2" fill="#e6e9ee" />
    </>
  );

  return (
    <svg
      className="gt-svg"
      viewBox="0 0 240 100"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`frame${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a5f69" />
          <stop offset=".3" stopColor="#14161a" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <linearGradient id={`lens${id}`} x1="0" y1="0" x2=".4" y2="1">
          <stop offset="0" stopColor="#05070b" />
          <stop offset=".65" stopColor="#1b2433" />
          <stop offset="1" stopColor="#4a5568" />
        </linearGradient>
        <linearGradient id={`shine${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`clip${id}`}>
          <path d={lens} />
        </clipPath>
      </defs>
      {half}
      <g transform="translate(240 0) scale(-1 1)">{half}</g>
      <path
        d="M103 41 Q120 27 137 41"
        fill="none"
        stroke={url("frame")}
        strokeWidth="7"
      />
      <path
        d="M103 38 Q120 24 137 38"
        fill="none"
        stroke="#c4cad4"
        strokeWidth="1.2"
      />
    </svg>
  );
}

const TRICKS = ["flip", "tilt", "sway", "peek", "spin"] as const;
type Trick = (typeof TRICKS)[number];

export function GlassesThemeToggle({
  illustration = <Sunglasses />,
}: GlassesThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [phase, setPhase] = useState<
    "idle" | "expanding" | "changing" | "collapsing"
  >("idle");
  const [flight, setFlight] = useState<Flight | null>(null);
  const [trick, setTrick] = useState<Trick | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      document.documentElement.removeAttribute("data-theme-switching");
    },
    [],
  );

  /* Attention-grabbing idle tricks */
  useEffect(() => {
    if (phase !== "idle") return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timeoutId: ReturnType<typeof setTimeout>;
    let cancelled = false;

    const schedule = () => {
      const delay = 4200 + Math.random() * 3600;
      timeoutId = setTimeout(() => {
        if (cancelled) return;
        if (document.hidden) {
          schedule();
          return;
        }
        const next = TRICKS[Math.floor(Math.random() * TRICKS.length)];
        setTrick(null);
        // restart animation cleanly
        requestAnimationFrame(() => setTrick(next));
        setTimeout(() => {
          if (!cancelled) setTrick(null);
        }, 1400);
        schedule();
      }, delay);
    };

    schedule();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [phase]);

  if (!theme) return null;

  const nextTheme = theme === "dark" ? "light" : "dark";

  const toggle = () => {
    if (busy.current || !button.current) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTheme(nextTheme);
      return;
    }

    busy.current = true;
    setTrick("flip");

    const rect = button.current.getBoundingClientRect();
    const icon = button.current.querySelector<HTMLElement>(".gt-object");
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(viewportWidth * 0.82, 560);
    const diameter = Math.ceil(Math.hypot(viewportWidth, viewportHeight)) + 80;

    setFlight({
      target: nextTheme,
      style: {
        "--gt-x": `${rect.left + rect.width / 2 - viewportWidth / 2}px`,
        "--gt-y": `${rect.top + rect.height / 2 - viewportHeight / 2}px`,
        "--gt-s": (icon?.offsetWidth ?? rect.width) / width,
        "--gt-w": `${width}px`,
        "--gt-d": `${diameter}px`,
        "--gt-in": `${EXPAND}ms`,
        "--gt-out": `${COLLAPSE}ms`,
      },
    });
    setPhase("expanding");

    const later = (callback: () => void, delay: number) => {
      timers.current.push(setTimeout(callback, delay));
    };

    later(() => {
      document.documentElement.setAttribute("data-theme-switching", "");
      flushSync(() => {
        setPhase("changing");
        setTheme(nextTheme);
      });
    }, EXPAND);
    later(() => setPhase("collapsing"), EXPAND + HOLD);
    later(() => {
      document.documentElement.removeAttribute("data-theme-switching");
      setPhase("idle");
      setFlight(null);
      setTrick(null);
      timers.current = [];
      busy.current = false;
    }, EXPAND + HOLD + COLLAPSE);
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`gt-button ${trick ? `gt-trick-${trick}` : ""}`}
        onClick={toggle}
        aria-label={`Switch to ${nextTheme} theme`}
        aria-disabled={phase !== "idle"}
        data-phase={phase}
        data-trick={trick ?? undefined}
      >
        <span className="gt-object" aria-hidden="true">
          {illustration}
        </span>
        <span className="gt-tooltip" aria-hidden="true">
          Switch theme
        </span>
      </button>
      {flight && typeof document !== "undefined"
        ? createPortal(
            <div
              className="gt-stage"
              data-phase={phase}
              style={flight.style}
              aria-hidden="true"
            >
              <div className="gt-wash" data-theme={flight.target} />
              <div className="gt-flyer">
                <span className="gt-object">{illustration}</span>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}