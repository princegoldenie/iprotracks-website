"use client";

import { useEffect, useState } from "react";

const firstLine = "Learn Anytime Anywhere -";
const secondLine = "While Earning";

export default function HeroTagline() {
  const [visible, setVisible] = useState("");
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const fullText = phase === 0 ? firstLine : secondLine;
    if (visible.length >= fullText.length) {
      const pause = window.setTimeout(() => {
        if (phase === 0) {
          setPhase(1);
          setVisible("");
        } else {
          setPhase(0);
          setVisible("");
        }
      }, 1100);
      return () => window.clearTimeout(pause);
    }
    const tick = window.setTimeout(() => setVisible(fullText.slice(0, visible.length + 1)), 75);
    return () => window.clearTimeout(tick);
  }, [visible, phase]);

  return (
    <h1 className="hero-tagline" aria-label="Learn Anytime Anywhere - While Earning">
      <span className="hero-tagline-brown">{phase === 0 ? visible : firstLine}</span>
      <span className="hero-tagline-gold">{phase === 1 ? visible : secondLine}</span>
      <span className="hero-tagline-caret" aria-hidden="true" />
    </h1>
  );
}
