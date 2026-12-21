"use client";

import { useEffect, useState } from "react";

const MAIN_TAGLINE = "Learn Anytime Anywhere - ";
const EARNING_TAGLINE = "While Earning";
const FULL_TAGLINE = MAIN_TAGLINE + EARNING_TAGLINE;

export default function TypewriterTagline() {
  const [visibleCharacters, setVisibleCharacters] = useState(0);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      interval = setInterval(() => {
        setVisibleCharacters((current) => {
          if (current >= FULL_TAGLINE.length) {
            if (interval) clearInterval(interval);
            return FULL_TAGLINE.length;
          }
          return current + 1;
        });
      }, 62);
    }, 250);

    return () => {
      clearTimeout(start);
      if (interval) clearInterval(interval);
    };
  }, []);

  const visibleText = FULL_TAGLINE.slice(0, visibleCharacters);
  const mainText = visibleText.slice(0, MAIN_TAGLINE.length);
  const earningText = visibleText.slice(MAIN_TAGLINE.length);

  return (
    <span className="typewriter-tagline" aria-label={FULL_TAGLINE.trim()}>
      <span className="tagline-main">{mainText}</span>
      <span className="tagline-earning">{earningText}</span>
      <span className="typewriter-caret" aria-hidden="true" />
      <span className="sr-only">{FULL_TAGLINE}</span>
    </span>
  );
}
