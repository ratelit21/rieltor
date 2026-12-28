"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveSceneHandle } from "../lib/hero-light-live/mount.mjs";

interface Props { posterUrl: string; outlineUrl: string; modelUrl: string; furnitureUrl: string; noticeUrl: string; }
type Phase = "poster" | "module" | "assets" | "render" | "ready" | "fallback" | "manual";
const label: Record<Phase, string> = {
  poster: "Статичный вид · 08:00",
  module: "Готовим 3D-планировку",
  assets: "Загружаем модель квартиры",
  render: "Настраиваем свет",
  ready: "3D-планировка готова",
  fallback: "3D недоступно · статичный вид в 08:00",
  manual: "Статичный вид · 08:00",
};

export function HeroLightLive({ posterUrl, outlineUrl, modelUrl, furnitureUrl, noticeUrl }: Props) {
  const [phase, setPhase] = useState<Phase>("poster");
  const [attempt, setAttempt] = useState(0);
  const [posterFailed, setPosterFailed] = useState(false);
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const slider = useRef<HTMLInputElement>(null), clock = useRef<HTMLOutputElement>(null);
  const period = useRef<HTMLSpanElement>(null), play = useRef<HTMLButtonElement>(null), day = useRef<HTMLButtonElement>(null), reset = useRef<HTMLButtonElement>(null), closer = useRef<HTMLButtonElement>(null), farther = useRef<HTMLButtonElement>(null), orientation = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    const abort = new AbortController();
    let handle: LiveSceneHandle | undefined, observer: IntersectionObserver | undefined, first = 0, second = 0, timeout: ReturnType<typeof setTimeout> | undefined, started = false;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const alive = () => !abort.signal.aborted && host.isConnected;
    const failure = () => {
      if (!alive()) return;
      if (timeout) clearTimeout(timeout);
      abort.abort();
      handle?.dispose();
      setPhase("fallback");
    };
    const start = () => {
      if (started || !alive()) return;
      started = true;
      observer?.disconnect();
      setPhase("module");
      // Permit the real SSR image/content to paint before starting the heavier client chunk.
      first = requestAnimationFrame(() => { second = requestAnimationFrame(async () => {
        if (!alive()) return;
        timeout = setTimeout(failure, 12000);
        try {
          const { mountLiveScene } = await import("../lib/hero-light-live/mount.mjs");
          if (!alive()) return;
          const c = canvas.current, s = slider.current, q = clock.current, p = period.current, b = play.current, r = reset.current, d = day.current, plus = closer.current, minus = farther.current, o = orientation.current;
          if (!c || !s || !q || !p || !b || !r || !d || !plus || !minus || !o) { failure(); return; }
          handle = mountLiveScene({ canvas: c, slider: s, clock: q, period: p, play: b, day: d, reset: r, closer: plus, farther: minus, orientation: o, modelUrl, furnitureUrl, signal: abort.signal,
            onPhase: mode => { if (alive()) setPhase(mode); },
            onReady: () => { if (alive()) { if (timeout) clearTimeout(timeout); setPhase("ready"); } },
            onError: failure,
          });
        } catch { failure(); }
      }); });
    };
    if (connection?.saveData && attempt === 0) setPhase("manual");
    else if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) start(); }, { rootMargin: "100px" });
      observer.observe(host);
    } else start();
    return () => { abort.abort(); observer?.disconnect(); cancelAnimationFrame(first); cancelAnimationFrame(second); if (timeout) clearTimeout(timeout); handle?.dispose(); };
  }, [attempt, modelUrl, furnitureUrl]);

  const ready = phase === "ready";
  const retry = () => { setPhase("poster"); setAttempt(value => value + 1); };
  return (
    <div className="hero-live" data-live-mode={phase} key={attempt}>
      <noscript><style>{`.hero-live-controls{display:none!important}@media(max-width:900px){.hero-live-page .light-stage{grid-template-areas:"copy" "model" "area" "note";}}`}</style></noscript>
      <div className="hero-live-stage" ref={stage}>
        <img className="hero-live-poster" src={posterFailed ? outlineUrl : posterUrl} width={1560} height={1300} fetchPriority="high" loading="eager" onError={() => setPosterFailed(true)} alt={posterFailed ? "Схема демонстрационной квартиры, 55 м²" : "Демонстрационная меблированная планировка в 08:00, статичный ракурс"} aria-hidden={ready || undefined} />
        <canvas className="hero-live-canvas" ref={canvas} data-notice={noticeUrl} tabIndex={ready ? 0 : -1} aria-hidden={!ready || undefined} aria-label="Интерактивная планировка 55 м². Перетащите в любом направлении для вращения; стрелки меняют ракурс, плюс и минус — масштаб, Home — исходный вид, пробел — вращение или пауза." aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown + - Home Space" />
        <div className="hero-live-status"><p role="status">{label[phase]}</p>{(phase === "fallback" || phase === "manual") && <button className="hero-live-retry" type="button" onClick={retry}>{phase === "manual" ? "Открыть 3D" : "Повторить 3D"}</button>}</div>
      </div>
      <fieldset className="hero-live-controls" disabled={!ready} aria-hidden={!ready || undefined}>
        <legend className="hero-live-sr">Время и ракурс планировки</legend>
        <div className="hero-live-toolbar">
          <output ref={clock} htmlFor="hero-live-minute" className="hero-live-clock" aria-label="Местное время" aria-live="off">08:00</output>
          <div className="hero-live-date">21 июня 2026 · UTC+5<span ref={period}>Солнечный свет</span></div>
          <button className="hero-live-day" ref={day} type="button" aria-pressed="false">Проиграть день</button>
        </div>
        <label className="hero-live-sr" htmlFor="hero-live-minute">Время суток, UTC плюс пять</label>
        <input ref={slider} id="hero-live-minute" className="hero-live-slider" type="range" min={0} max={1439} step={1} defaultValue={480} aria-valuetext="08:00, местное время" />
        <div className="hero-live-ticks" aria-hidden="true"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span></div>
        <div className="hero-live-actions" aria-label="Ракурс планировки">
          <button ref={farther} type="button" aria-label="Отдалить планировку">−</button><button ref={closer} type="button" aria-label="Приблизить планировку">+</button>
          <button ref={play} type="button" aria-pressed="false">Вращать</button><button ref={reset} type="button">Вернуть вид</button>
        </div>
        <p className="hero-live-hint">Перетаскивайте для вращения · колесо или щипок для масштаба.<span ref={orientation} className="hero-live-sr" aria-live="off">Поворот 25°, наклон 50°, масштаб 100%</span></p>
      </fieldset>
    </div>
  );
}
