"use client";

import { useEffect, useState } from "react";

const TOKENS = ["bg", "surface", "line", "fg", "accent", "hud"] as const;
export type Palette = Record<(typeof TOKENS)[number], string> & { dark: boolean };

/** Current theme colors as hex strings, straight from the CSS variables. */
export function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const colors = Object.fromEntries(
    TOKENS.map((t) => {
      const hex = styles.getPropertyValue(`--${t}`).trim();
      // the minifier may shorten #ffffff to #fff
      return [t, hex.length === 4 ? "#" + [...hex.slice(1)].map((c) => c + c).join("") : hex];
    }),
  );
  return { ...colors, dark: document.documentElement.classList.contains("dark") } as Palette;
}

/** Re-renders when the theme is switched. Client-only (scenes are never server-rendered). */
export function usePalette(): Palette {
  const [palette, setPalette] = useState(readPalette);
  useEffect(() => {
    const observer = new MutationObserver(() => setPalette(readPalette()));
    observer.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return palette;
}
