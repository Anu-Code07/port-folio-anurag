/** Three palettes over one layout. Tokens live in globals.css under [data-theme]; the 3D scene re-reads them on change. */
export const THEMES = [
  { id: "noir", label: "Noir" },
  { id: "blanc", label: "Blanc" },
  { id: "ink", label: "Ink & Peach" },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];

export function currentTheme(): ThemeId {
  const t = document.documentElement.dataset.theme;
  return (THEMES.find((x) => x.id === t)?.id ?? "noir") as ThemeId;
}

export function setTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
  try { localStorage.setItem("theme", id); } catch {}
  window.dispatchEvent(new CustomEvent("themechange", { detail: id }));
}

/**
 * Runs before paint (inlined in layout): ?theme= wins, then the saved choice.
 * Also decides the intro: desktop with motion allowed -> html.intro (the hero waits for the particle wordmark).
 */
export const THEME_BOOT = `try{var h=document.documentElement;if(matchMedia('(min-width: 761px) and (pointer: fine)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){h.classList.add('intro')}}catch(e){}try{var q=new URLSearchParams(location.search).get('theme'),s=localStorage.getItem('theme'),t=q||s;if(/^(noir|blanc|ink)$/.test(t))document.documentElement.dataset.theme=t}catch(e){}`;
