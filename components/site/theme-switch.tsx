"use client";
import { useEffect, useState } from "react";
import { THEMES, currentTheme, setTheme, type ThemeId } from "@/lib/theme";

/** One button: cycles the palette. The swatch shows the next accent; the label names the current theme. */
export function ThemeSwitch() {
  const [t, setT] = useState<ThemeId>("noir");
  useEffect(() => {
    setT(currentTheme());
    const on = (e: Event) => setT((e as CustomEvent<ThemeId>).detail);
    window.addEventListener("themechange", on);
    return () => window.removeEventListener("themechange", on);
  }, []);
  const i = THEMES.findIndex((x) => x.id === t);
  const next = THEMES[(i + 1) % THEMES.length]!;
  return (
    <button type="button" className="theme" onClick={() => setTheme(next.id)} aria-label={`Theme: ${THEMES[i]!.label}. Switch to ${next.label}`} title={`Switch to ${next.label}`}>
      <span className="sw" data-for={next.id} aria-hidden="true" />
      <span className="tl">{THEMES[i]!.label}</span>
    </button>
  );
}
