"use client";

import { useEffect, useState } from "react";

export function RotatingHeroTitle({ titles }: { titles: string[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (
      titles.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % titles.length);
    }, 2800);

    return () => window.clearInterval(timer);
  }, [titles.length]);

  const activeTitle = titles[activeIndex] ?? titles[0] ?? "";

  return (
    <span className="hero-title-rotation">
      <span key={activeTitle} aria-hidden="true" className="hero-title-current">
        {activeTitle}
      </span>
      <span className="sr-only">{titles.join(", ")}</span>
    </span>
  );
}
