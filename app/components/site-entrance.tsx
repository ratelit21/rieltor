"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { createPageReveal } from "../lib/image-reveal";
import { withBasePath } from "../lib/paths";

gsap.registerPlugin(useGSAP);

const itemSelector = [
  ".site-header", ".hero > *", ".home-catalogue .section-heading", ".home-list .property-card",
  ".about-panel", ".about-principles > article", ".faq-section > *", ".home-contact-panel", ".site-footer",
  "#main.page-shell",
].join(",");

const frames = [
  { name: "light", image: "/images/living-space.webp" },
  { name: "realtor", image: "/images/entrance-realtor-back.webp" },
  { name: "room", image: "/images/living-space.webp" },
];

export function SiteEntrance({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  const previousPath = useRef<string | null>(null);
  const pathname = usePathname();

  useGSAP((_context, contextSafe) => {
    const root = container.current;
    if (!root || !contextSafe) return;
    const initialState = document.documentElement.dataset.entrance;
    const firstDocument = previousPath.current === null && pathname === "/" && initialState === "eligible";
    // React may repeat setup before the first asynchronous image decode completes.
    const repeatedSetup = previousPath.current === pathname && initialState === "claimed";
    previousPath.current = pathname;
    if (!firstDocument && !repeatedSetup) {
      document.documentElement.dataset.entrance = "rest";
      return;
    }
    document.documentElement.dataset.entrance = "claimed";
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let generation = 0;
    let timeline: gsap.core.Timeline | undefined;
    let fallback: ReturnType<typeof setTimeout> | undefined;

    function detach() {
      window.removeEventListener("pointerdown", finish, true);
      window.removeEventListener("wheel", finish);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("resize", finish);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", finish);
      clearTimeout(fallback);
    }
    function finish() {
      generation++;
      root!.dataset.entrance = "rest";
      timeline?.revert();
      timeline = undefined;
      detach();
    }
    function onVisibility() { if (document.hidden) finish(); }

    const play = contextSafe(() => {
      if (disposed) return;
      finish();
      if (motion.matches) return;
      const current = ++generation;
      root.dataset.entrance = "pending";
      fallback = setTimeout(finish, 800);
      window.addEventListener("pointerdown", finish, { capture: true, passive: true });
      window.addEventListener("wheel", finish, { passive: true });
      window.addEventListener("keydown", finish);
      window.addEventListener("resize", finish);
      document.addEventListener("visibilitychange", onVisibility);
      motion.addEventListener("change", finish);

      const photos = [...new Set(frames.map(frame => frame.image))].map(source => {
        const photo = new Image();
        photo.src = withBasePath(source);
        return photo.decode();
      });
      const start = contextSafe(() => {
        if (disposed || generation !== current || root.dataset.entrance !== "pending") return;
        if (document.documentElement.dataset.entrance !== "claimed") { finish(); return; }
        if (motion.matches) { finish(); return; }
        const layers = Array.from(root.querySelectorAll<HTMLElement>(".entrance-layer")).map(el => ({
          el, image: el.querySelector<HTMLElement>(".entrance-layer-image")!,
        }));
        const base = root.querySelector<HTMLElement>(".entrance-base");
        const items = Array.from(root.querySelectorAll<HTMLElement>(itemSelector));
        if (!base || !layers.length || !items.length) { finish(); return; }
        clearTimeout(fallback);
        timeline = createPageReveal(layers, items, base);
        timeline.eventCallback("onComplete", finish);
        timeline.timeScale(window.matchMedia("(max-width: 700px)").matches ? 2 : 1.65);
        root.dataset.entrance = "running";
        document.documentElement.dataset.entrance = "rest";
        timeline.play(0);
      });
      Promise.all(photos).then(start).catch(() => {
        if (!disposed && generation === current) finish();
      });
    });

    function onPageShow(event: PageTransitionEvent) { if (event.persisted) finish(); }
    window.addEventListener("pageshow", onPageShow);
    play();
    return () => {
      disposed = true;
      finish();
      window.removeEventListener("pageshow", onPageShow);
    };
  }, { scope: container, dependencies: [pathname], revertOnUpdate: true });

  return <div ref={container} className="site-entrance" data-entrance="rest" suppressHydrationWarning>
    {children}
    <div className="entrance-layers" aria-hidden="true"><div className="entrance-base" />{frames.map(frame => <div key={frame.name} className={`entrance-layer entrance-layer-${frame.name}`} style={{ "--entrance-photo": `url("${withBasePath(frame.image)}")` } as CSSProperties}><div className="entrance-layer-image"><span className="entrance-layer-photo" /></div></div>)}</div>
  </div>;
}
