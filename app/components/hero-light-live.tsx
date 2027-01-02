"use client";

import { useEffect, useRef, useState } from "react";
import { withBasePath } from "../lib/paths";

type Phase = "loading" | "ready" | "error";
type PosterState = "intro" | "full" | "fade" | "done";
type Runtime = Window & typeof globalThis & {
  g2Snapshot?: () => {
    frame: number;
    minute: number;
    auto: boolean;
    playing: boolean;
    view: { yaw: number; pitch: number; zoom: number; detail: number };
  };
};

// The embedded runtime stays byte-identical. The outer viewer owns its
// dimensions; the iframe divides that fixed space into scene and controls.
const embedStyles = `
html,body{height:100%;width:100%;overflow:hidden;background:#f2e3d0}
main{height:100%;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto;justify-content:stretch}
.meta,footer{display:none}
:root{--edge:clamp(12px,2.4vw,36px);--control-border:#8b6b5c;--raised:#fff4e4}
.stage{display:grid;grid-template-columns:10% minmax(0,80%) 10%;grid-template-rows:minmax(0,1fr);min-height:0;align-items:stretch}
.viewport{height:100%;min-height:0;min-width:0;grid-column:2;grid-row:1}
.day{gap:clamp(12px,3vw,42px);padding:6px 0 9px;margin:0 var(--edge);min-width:0}
.clock-block{gap:12px}
output{font-size:40px;line-height:1}
#time{height:44px}
.ticks{margin-top:-4px;line-height:16px}
#scene{opacity:0}
#scene[data-ready=true]{opacity:1}
#status{visibility:hidden}
/* One camera panel in the existing right rail. The zoom pair shares a seam. */
.orbit-tools{
 grid-column:3;grid-row:1;align-self:center;margin:0;min-width:0;
 display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
 grid-template-areas:"title title" "orbit orbit" "zoom zoom" "out in" "reset reset" "tilt tilt";
 justify-self:center;width:min(112px,100% - 8px);gap:6px 0;
 padding:9px clamp(2px,5vw - 48px,8px) 8px;
 background:var(--raised);border-radius:8px;
 box-shadow:inset 0 0 0 1px var(--control-border),0 3px 6px #381e2a14
}
.orbit-tools::before,.orbit-tools::after{text-align:center;font-size:13px;line-height:18px;font-weight:550}
.orbit-tools::before{content:attr(aria-label);grid-area:title}
.orbit-tools::after{content:"Масштаб";grid-area:zoom;padding-top:4px;color:var(--muted)}
.orbit-tools button,#day{
 border-radius:5px;font-size:14px;font-weight:550;line-height:1.2;white-space:nowrap
}
#orbit{grid-area:orbit}
#play{width:100%;height:60px;gap:3px;background:var(--linen);box-shadow:inset 0 0 0 1px var(--control-border)}
#play svg{width:28px;height:28px}
#out,#in{background:var(--linen);border:1px solid var(--control-border)}
#out{grid-area:out;border-radius:5px 0 0 5px}
#in{grid-area:in;border-radius:0 5px 5px 0;border-left:0}
#out svg,#in svg{width:26px;height:26px}
#reset{grid-area:reset;border:0;gap:6px}
#reset::after{content:"Сброс"}
#inspect{grid-area:tilt;box-shadow:inset 0 0 0 1px var(--control-border)}
#hero button[aria-pressed=true]:enabled,#hero #day{
 background:var(--plum);color:var(--linen);box-shadow:none
}
#hero #day[aria-pressed=true]:enabled{background:var(--clay)}
#day{justify-content:center;gap:6px;min-height:48px}
#day svg{background:none;color:inherit;border-radius:0;width:24px;height:24px;padding:0}
#day path{transform-origin:center;transform:scale(2);stroke-width:1.5}
#day .start{fill:currentColor;stroke-width:1}
#hero button:enabled:hover{background:var(--linen);color:var(--clay);box-shadow:inset 0 0 0 2px var(--clay)}
#hero button[aria-pressed=true]:enabled:hover,#hero #day:enabled:hover{background:var(--clay);color:var(--linen);box-shadow:inset 0 0 0 2px var(--plum)}
#hero .orbit-tools button:enabled:active,#hero #day:enabled:active{background:var(--plum);color:var(--linen);box-shadow:inset 0 0 0 3px var(--control-border)}
#hero button:disabled,#hero #day:disabled{background:var(--linen);color:var(--muted);box-shadow:none;opacity:.65}
#hero :focus-visible{position:relative;z-index:1;outline:2px solid var(--clay);outline-offset:2px}
#hero #scene:focus-visible,#hero #time:focus-visible{outline-offset:-4px}
#time{
 appearance:none;background:transparent;color:var(--clay);
 --track:linear-gradient(to right,var(--clay) var(--progress),#c4af9a var(--progress));
 --keyline:inset 0 0 0 1px var(--control-border)
}
#time:enabled:hover{color:var(--plum)}
#time:enabled:active{color:var(--plum);cursor:grabbing;outline:2px solid var(--clay);outline-offset:-4px}
#time::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:var(--track);box-shadow:var(--keyline)}
#time::-moz-range-track{height:8px;border-radius:4px;background:var(--track);box-shadow:var(--keyline)}
#time::-webkit-slider-thumb{
 appearance:none;margin-top:-7px;box-sizing:border-box;width:22px;height:22px;
 border-radius:50%;background:currentColor;border:2px solid var(--linen);box-shadow:0 0 0 1px currentColor
}
#time::-moz-range-thumb{
 box-sizing:border-box;width:22px;height:22px;
 border-radius:50%;background:currentColor;border:2px solid var(--linen);box-shadow:0 0 0 1px currentColor
}
@media (min-width:1001px) and (max-height:360px){
 .orbit-tools{row-gap:2px;padding-block:4px}
 .orbit-tools::after{display:none}
 #play{height:54px}
}
@media (max-width:1000px){
 .stage{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto}
 .viewport{grid-column:1;grid-row:1}
 .orbit-tools{
  grid-column:1;grid-row:2;order:0;align-self:auto;justify-content:center;
  grid-template-areas:"orbit out in reset tilt";grid-template-columns:68px 48px 48px 72px 84px;
  width:100%;gap:0;padding:0;border-top:1px solid var(--rule);border-radius:0;box-shadow:none
 }
 .orbit-tools::before,.orbit-tools::after{display:none}
 #orbit{margin-right:4px}
 #reset,#inspect{margin-left:4px}
 .orbit-tools button{height:44px;padding:0;font-size:13px}
 #play,#reset{height:44px;flex-direction:column;gap:1px;font-size:12px}
 #play span{display:inline}
 #play svg,#reset svg{width:22px;height:22px}
 #hero .orbit-tools :focus-visible{outline-offset:-2px}
}
@media (max-width:760px){
 .day{grid-template-columns:minmax(0,1fr) auto;gap:0 10px;padding:8px 0 6px}
 .track{grid-row:2;grid-column:1/-1}
 output{font-size:32px;line-height:1.05}
 .clock-block p{margin-top:1px}
 #day{min-width:140px;min-height:44px;gap:4px;font-size:13px}
}
@media (max-width:331px){
 .orbit-tools{grid-template-columns:1fr 44px 44px 1fr 78px;padding:0 4px}
 #inspect{font-size:12px}
}
@media (max-width:285px){
 .orbit-tools{grid-template-columns:1fr 44px 44px 1fr 72px;padding:0}
 #play span,#reset::after{display:none}
 #orbit,#reset,#inspect{margin:0}
}
@media (forced-colors:active){
 #hero button:not(:focus-visible){outline:1px solid ButtonText;outline-offset:-1px}
 #hero button[aria-pressed=true]{outline-style:double;outline-width:3px}
 #time{appearance:auto}
}
`;

// Keep in sync with intro-poster and the .3s fade in svet.css.
const INTRO_END = 1400;
const FADE_MS = 300;
const INPUT_EVENTS = ["pointerdown", "keydown", "wheel", "click", "input"];
const LISTEN: AddEventListenerOptions = { capture: true, passive: true };

const desktopPoster = withBasePath("/images/hero-light/full-poster-1440.webp");
const compactPoster = withBasePath("/images/hero-light/full-poster-390.webp");

export function HeroLightLive({ src, planHref }: { src: string; planHref: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const poster = useRef<HTMLPictureElement>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [attached, setAttached] = useState(false);

  useEffect(() => {
    const iframe = frame.current;
    const cover = poster.current;
    if (!iframe || !cover) return;
    const image = cover.querySelector("img");
    const html = document.documentElement;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let interrupted = html.dataset.entranceInput === "true";
    let onInput = () => {};
    let cleanup = () => {};
    let current: Document | null = null;

    // Written directly so that an interruption takes effect in the same event.
    const show = (state: PosterState) => { cover.dataset.poster = state; };
    const endIntro = () => { if (html.dataset.entrance === "running") html.dataset.entrance = "rest"; };
    const interrupt = (event: Event) => {
      if (event.type === "keydown" && ["Shift", "Control", "Alt", "Meta"].includes((event as KeyboardEvent).key)) return;
      interrupted = true;
      endIntro();
      if (cover.dataset.poster === "intro") show("full");
      onInput();
    };
    const listen = (target: Window, on: boolean) => INPUT_EVENTS.forEach(name => {
      if (on) target.addEventListener(name, interrupt, LISTEN);
      else target.removeEventListener(name, interrupt, LISTEN);
    });
    const fail = () => { show("full"); setPhase("error"); setAttached(false); };

    const attach = () => {
      cleanup();
      cleanup = () => {};
      onInput = () => {};
      current = null;
      cover.removeAttribute("style");
      let doc: Document | null = null;
      try { doc = iframe.contentDocument; } catch { fail(); return; }
      if (!doc || doc.URL === "about:blank") return;
      const main = doc.getElementById("hero");
      const canvas = doc.getElementById("scene") as HTMLCanvasElement | null;
      const play = doc.getElementById("play") as HTMLButtonElement | null;
      const view = iframe.contentWindow as Runtime | null;
      if (!main || !canvas || !play || !view) { fail(); return; }
      current = doc;

      const style = doc.createElement("style");
      style.textContent = embedStyles;
      doc.head.appendChild(style);

      // Manual seeks emit input. Playback writes value and aria-valuetext together.
      const slider = doc.querySelector<HTMLInputElement>("#time");
      let lastMinute = -1;
      const syncProgress = () => {
        if (!slider || slider.valueAsNumber === lastMinute) return;
        lastMinute = slider.valueAsNumber;
        slider.style.setProperty("--progress", `${100 * lastMinute / Number(slider.max)}%`);
      };
      const timeObserver = new view.MutationObserver(syncProgress);
      if (slider) {
        syncProgress();
        slider.addEventListener("input", syncProgress);
        timeObserver.observe(slider, { attributes: true, attributeFilter: ["aria-valuetext"] });
      }

      // Only the canvas owns orbit-wheel events. The empty margins and controls
      // remain a page-scroll lane even though the embedded document is fixed.
      const forwardWheel = (event: WheelEvent) => {
        if (event.composedPath().includes(canvas) || event.defaultPrevented || event.ctrlKey || event.metaKey || !event.deltaY || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
        if (event.composedPath().some(node => node instanceof view.HTMLInputElement)) return;
        event.preventDefault();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
        window.scrollBy({ top: event.deltaY * unit, behavior: "instant" });
      };
      doc.addEventListener("wheel", forwardWheel, { passive: false });

      const fit = () => {
        // The iframe's own vw and media queries exclude a classic page scrollbar.
        const box = canvas.getBoundingClientRect();
        if (box.width > 0 && box.height > 0) {
          Object.assign(cover.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        }
      };

      let raf = 0;
      let timer = 0;
      let stage: "wait" | "hold" | "fade" | "live" | "error" = "wait";
      let started = false;
      const cancel = () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(timer);
        raf = timer = 0;
      };
      const afterFrames = (count: number, next: () => void) => {
        raf = window.requestAnimationFrame(() => {
          raf = 0;
          if (count > 1) afterFrames(count - 1, next);
          else next();
        });
      };
      const atHome = () => {
        const now = view.g2Snapshot?.();
        if (!now) return false;
        const { yaw, pitch, zoom, detail } = now.view;
        return !now.auto && !now.playing && now.minute === 480
          && Math.abs(yaw + 17) < .01 && Math.abs(pitch - 28) < .01 && Math.abs(zoom - 1) < .001 && detail === 0;
      };
      const release = () => {
        cancel();
        stage = "live";
        delete html.dataset.entranceInput;
        show("done");
        setPhase("ready");
        listen(window, false);
        listen(view, false);
        onInput = () => {};
      };
      const complete = () => {
        release();
        if (started || interrupted || motion.matches || play.disabled) return;
        if (play.getAttribute("aria-pressed") !== "false" || !atHome()) return;
        started = true;
        play.click();
      };
      const handoff = () => {
        cancel();
        show("full");
        if (interrupted || motion.matches || !atHome() || (image?.complete && !image.naturalWidth)) { complete(); return; }
        stage = "fade";
        void cover.offsetWidth;
        show("fade");
        timer = window.setTimeout(complete, FADE_MS + 20);
      };
      const introLeft = () => {
        if (html.dataset.entrance !== "running" || cover.dataset.poster !== "intro") return 0;
        const reveal = cover.getAnimations?.()[0];
        if (reveal) {
          if (reveal.playState === "finished") return 0;
          const end = Number(reveal.effect?.getComputedTiming().endTime ?? 0);
          return Math.max(0, end - Number(reveal.currentTime ?? 0));
        }
        if (typeof cover.getAnimations === "function") return 0;
        const begin = performance.getEntriesByName("site-entrance-start")[0]?.startTime ?? 0;
        return Math.max(0, begin + INTRO_END - performance.now());
      };
      const awaitIntro = () => {
        const left = introLeft();
        if (left > 0) timer = window.setTimeout(awaitIntro, Math.max(16, left));
        else handoff();
      };

      const read = () => {
        const ready = canvas.getAttribute("data-ready");
        if (ready === "true") {
          if (stage !== "wait") return;
          stage = "hold";
          // data-ready follows a verified render; two more frames let the
          // runtime redraw at the embedded size before the canvas is exposed.
          afterFrames(2, () => {
            if (canvas.getAttribute("data-ready") !== "true") return;
            fit();
            if (interrupted || motion.matches) handoff();
            else awaitIntro();
          });
        } else if (ready === "error") {
          cancel();
          stage = "error";
          onInput = () => {};
          endIntro();
          show("full");
          setPhase("error");
        } else setPhase("loading");
      };

      onInput = () => {
        if (stage === "fade") release();
        else if (stage === "hold") {
          // The first frame is already verified by the runtime.
          if (timer) release();
          else { cancel(); afterFrames(1, release); }
        }
      };
      const onMotion = () => {
        if (!motion.matches) return;
        interrupted = true;
        endIntro();
        if (cover.dataset.poster === "intro") show("full");
        if (stage === "fade" || (stage === "hold" && timer)) release();
      };
      const onHide = () => {
        cancel();
        stage = "wait";
        onInput = () => {};
        show("full");
        setPhase("loading");
        setAttached(false);
      };
      const onShow = (event: PageTransitionEvent) => { if (event.persisted) attach(); };

      if (interrupted || motion.matches || html.dataset.entrance !== "running") show("full");
      setPhase("loading");
      listen(window, true);
      listen(view, true);
      motion.addEventListener("change", onMotion);
      view.addEventListener("pagehide", onHide);
      view.addEventListener("pageshow", onShow);

      const resize = new view.ResizeObserver(fit);
      resize.observe(main);
      resize.observe(canvas);
      const observer = new view.MutationObserver(read);
      observer.observe(canvas, { attributes: true, attributeFilter: ["data-ready"] });
      // A module that failed to evaluate never sets data-ready.
      const watchdog = window.setTimeout(() => {
        if (!canvas.hasAttribute("data-ready") && !("g2Snapshot" in view)) {
          endIntro();
          show("full");
          setPhase("error");
        }
      }, 1500);
      fit();
      read();
      setAttached(true);
      cleanup = () => {
        cancel();
        resize.disconnect();
        observer.disconnect();
        timeObserver.disconnect();
        slider?.removeEventListener("input", syncProgress);
        slider?.style.removeProperty("--progress");
        window.clearTimeout(watchdog);
        doc.removeEventListener("wheel", forwardWheel);
        motion.removeEventListener("change", onMotion);
        view.removeEventListener("pagehide", onHide);
        view.removeEventListener("pageshow", onShow);
        listen(view, false);
        listen(window, false);
        style.remove();
      };
    };

    const onLoad = () => {
      let doc: Document | null = null;
      try { doc = iframe.contentDocument; } catch { /* attach reports it */ }
      if (doc && doc === current) return;
      attach();
    };

    listen(window, true);
    iframe.addEventListener("load", onLoad);
    let loaded = true;
    try { loaded = iframe.contentDocument?.readyState === "complete"; } catch { /* attach reports it */ }
    if (loaded) attach();
    return () => {
      iframe.removeEventListener("load", onLoad);
      cleanup();
      listen(window, false);
    };
  }, [src]);

  const status = phase === "ready" ? "3D-планировка готова" : phase === "error" ? "Статичное изображение. 3D-планировка сейчас недоступна." : "Загружаем 3D-планировку…";

  return (
    <div className="hero-slice" data-ready={phase} data-attached={attached}>
      <iframe
        ref={frame}
        className="hero-slice-frame"
        src={src}
        scrolling="no"
        title="Интерактивная 3D-демонстрация: условная планировка 55 м², ракурс и время суток"
      />
      <picture ref={poster} className="hero-slice-poster" data-poster="intro" aria-hidden="true">
        <source media="(max-width: 1000px)" srcSet={compactPoster} width={390} height={289} />
        <img src={desktopPoster} width={1096} height={711} alt="" loading="eager" fetchPriority="high" decoding="async" draggable={false} />
      </picture>
      <div className="hero-slice-status">
        <p role="status">{status}</p>
        {phase === "error" && <p className="hero-slice-fallback"><a href="#apartments">Перейти к планировкам</a><a href={planHref}>Открыть свет на плане 2D</a></p>}
      </div>
    </div>
  );
}
