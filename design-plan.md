# Portfolio redesign: design plan

## Read the room
Mode: redesign-overhaul (owner: "update things as you please"). Archetype: experimental, type-led register.
Dials (Overview prose): Density 4, balanced reading; Variance 6, asymmetric chapters on a single rail; Motion 7, one continuous scrubbed signature plus a single load sequence.

## SPINES
1. Workbench: each project is a device on a desk; pick one up and it runs. Replay: pick up another.
2. Orbit of five: the projects orbit; scroll moves the camera around them. Replay: scroll.
3. Changelog: the portfolio is a git log; scroll writes the history and each commit unfolds into a project. Replay: scroll back un-writes it.
4. Hands on glass: the page is a phone; projects are apps on a home screen. Replay: open another app.
5. Signal line: one live line threads the page and morphs into each project's shape. Replay: scroll.
6. The spec compiles: the page starts as a written spec and compiles into UI as you scroll. Replay: scroll.

## SEED
key=bc469b66 scope=direction spines=6, ASSIGNED SPINE 3. Challengers: brutalist, corporate-luxury; spine 3 wins on audience identification (engineers and hiring managers read a git log instantly) and product clarity (one commit per project).
Anchor: key=b4df3eb1, verdigris copper (mono-oklch-depth), ground oklch(0.34 0.055 170), accent oklch(0.84 0.10 165).

## Anti-attractor
Rejected reflexes: deep-space black with neon (the previous site), Inter/Geist display, centered hero with a card grid of projects. Next reflexes also rejected: a pure terminal pastiche in all-mono, and bento cards of projects.

## Contract
THESIS: The portfolio is his commit history; it refuses the space-theme hero, skill-chip cloud and project card grid.
OWN-WORLD: Verdigris ground, copper for hashes and HEAD, mint for what is live; Fraunces headlines, Geist body, Geist Mono for git data; one branch rail runs the whole page.
STORY: Who: frontend and mobile engineer, SDE 2 at Scapia. Proof: Scapia Store at INR 1.2 crore a month, server-driven UI, payments SDKs. Work: Mobius, Neuron, SpecDrive, Pulse, Orbit Notes. How: four companies as branches merged into main. Ask: email him.
FIRST-VIEWPORT: Two-line H1 left, primary action "See the work" under the lede; right, a live `git log --graph` of the five repos with real hashes drawing in.
FORM+SEED: spine 3, roll bc469b66, anchor b4df3eb1.
SIGNATURE: verb commit; medium the branch rail and commit nodes; trigger scroll (scrubbed); replay scroll back un-writes the rail and re-lands each commit.
FINISH: the direction ends with DESIGN.md and the ladder; the build ends with the review chunk's verdict.

## Amendments
- Owner asked for links (website, GitHub) instead of embedded live demos, and for sound to be removed.
- Built directly by the authorized executor (no /frontend-dev installed).
- Themes: three switchable palettes with their own type. Noir (default, after noth.in: near-black, off-white, ultramarine #2500AD brightened for dark; Host Grotesk), Blanc (light, exact #2500AD; Instrument Serif over Instrument Sans), Ink & Peach (the previous look; Fraunces over Geist). Switch in the nav, `?theme=` in the URL, remembered per browser.
- 3D layer (desktop only): one fixed three.js canvas behind the page. First visit per session, the wordmark assembles from particles, then scatters into dust as the hero rises (failsafe 3.2s). Scroll drives the camera down a commit graph: main is written in the accent to the reading line, project commits light at their section, career branches merge in; scrolling back un-writes it. Phones, touch, reduced motion and no-WebGL never download it.
- Link preview: app/opengraph-image.png, a frame of the intro.
- Black hole (owner's video): beside the headline, above it on phones and tablets, and a second one by the contact heading. Screen-blended in Noir, turned to peach in Ink, inverted and multiplied in Blanc. Loads after first paint, pauses off screen; reduced motion and data saver get the still frame.
- Black hole motion (owner asked for it site-wide): the particle name forms under the buttons, then falls into orbit; leaving the hero, the black hole swallows the text; section headings spiral out of a point; project media is pulled away once passed; clicking a black hole throws its dust out. The commit graph starts under the first black hole and ends in the last, never crossing either.
- Splash (owner asked for one, skippable, phone and desktop): dust writes the name while a counter runs, it collapses, the page opens out of the black hole. Under 1.5 s, once per session, any input skips it; none for reduced motion or deep links. Inline and above an already painted page, so it does not delay the text.
- Phones: the black hole is held on screen while the hero scrolls and each line drains into it, then it collapses; a 2D canvas carries the dust (no three.js); tap for a burst; screenshots tip in and get pulled away; the page ends in the second black hole.
