/*
THESIS      The portfolio is his commit history; it refuses the space-theme hero, skill-chip cloud and project card grid.
OWN-WORLD   Three themes (Noir default, Blanc, Ink & Peach), each its own palette and type; Geist Mono for git data;
            one branch rail runs the page, and a 3D commit graph runs behind it on desktop.
STORY       Who: frontend and mobile engineer, SDE 2 at Scapia. Proof: Scapia Store at INR 1.2 crore a month, server-driven
            UI, payments SDKs. Work: Crumbs, Mobius, Neuron, SpecDrive, Pulse, Orbit Notes. How: four companies merged into main.
            Ask: email him.
FIRST-VIEW  Two-line H1 left, "See the work" under the lede; right, a live git log --graph of the six repos with real hashes.
FORM+SEED   Spine 3 (changelog), roll bc469b66, anchor b4df3eb1 (verdigris copper).
SIGNATURE   Verb commit; medium the branch rail, commit nodes and the 3D graph; trigger scroll (scrubbed); replay: scroll
            back un-writes the rail and the graph. Intro: the wordmark assembles from particles and scatters into dust.
*/
import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono, Host_Grotesk, Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { SPLASH_BOOT } from "@/lib/splash";
import { THEME_BOOT } from "@/lib/theme";

// Each theme brings its own type: Noir = Host Grotesk, Blanc = Instrument Serif + Sans, Ink = Fraunces + Geist.
// Only the default theme's faces preload, with display: optional so text paints once and never repaints on a
// font swap (fast LCP); the other themes' faces load when picked.
const display = Fraunces({ variable: "--font-display", subsets: ["latin"], axes: ["opsz", "SOFT"], display: "swap", preload: false });
const grotesk = Host_Grotesk({ variable: "--font-grotesk", subsets: ["latin", "latin-ext"], /* latin-ext carries ₹, used in the hero */ style: ["normal", "italic"], display: "optional" });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap", preload: false });
const isans = Instrument_Sans({ variable: "--font-isans", subsets: ["latin"], display: "swap", preload: false });
const sans = Geist({ variable: "--font-sans", subsets: ["latin"], display: "swap", preload: false });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"], display: "optional" });

export const metadata: Metadata = {
  metadataBase: new URL("https://port-folio-anurag.vercel.app"),
  title: "Anurag Kumar Singh: mobile and frontend engineer",
  description:
    "Anurag Kumar Singh ships mobile apps and the tools that build them: Scapia Store at ₹1.2 crore a month, server-driven UI, payments SDKs, and Mobius, Neuron and SpecDrive for AI-native development.",
  openGraph: {
    title: "Anurag Kumar Singh: I ship the apps, and the tools that ship them",
    description: "Software engineer at Scapia. React, React Native, Flutter, Next.js, and AI developer tooling.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#121a2b" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="noir" className={`${display.variable} ${sans.variable} ${mono.variable} ${grotesk.variable} ${serif.variable} ${isans.variable}`} suppressHydrationWarning>
      <head>
        {/* Mark JS before paint so the intro can rise without a flash; without JS everything stays visible. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js');" + THEME_BOOT + ";" + SPLASH_BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
