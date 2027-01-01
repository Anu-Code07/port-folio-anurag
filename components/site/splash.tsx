import { SPLASH_HTML, SPLASH_RUN } from "@/lib/splash";

/** See lib/splash.ts. Hidden unless the boot script in <head> put "splash" on <html>, so without JS there is no splash. */
export function Splash() {
  return (
    <>
      {/* the script below owns what is inside, so React must not compare it */}
      <div id="splash" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SPLASH_HTML }} />
      <script dangerouslySetInnerHTML={{ __html: SPLASH_RUN }} />
    </>
  );
}
