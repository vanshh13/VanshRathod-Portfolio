"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fades + slides children in the first time (and every time) they cross
 * into view, and resets when they scroll back out — so the motion
 * replays whether the user scrolls down or back up.
 */
export function Reveal({
  children,
  delay = 0,
  className = "",
  from = "up",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  /** Direction the element travels in from. */
  from?: "up" | "down" | "left" | "right";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setVisible(entry.isIntersecting));
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform = {
    up: "translate-y-10",
    down: "-translate-y-10",
    left: "translate-x-10",
    right: "-translate-x-10",
  }[from];

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transform-gpu transition-all duration-700 ease-out ${
        visible
          ? "translate-x-0 translate-y-0 opacity-100 blur-0"
          : `${hiddenTransform} opacity-0 blur-[2px]`
      } ${className}`}
    >
      {children}
    </div>
  );
}