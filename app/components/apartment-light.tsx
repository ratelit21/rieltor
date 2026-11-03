"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Pause, Play, Sun, Sunrise, Sunset } from "lucide-react";
import { matchingLightModel, prepareFloor, renderLightField, solarDay, solarDirection, todayAtLocation, validSolarDate } from "../lib/plan-light";
import type { Property } from "../lib/property-types";
import { PlanViewer } from "./plan-viewer";

type SelectedPlan = Pick<Property, "slug" | "title" | "plan" | "planHash" | "planWidth" | "planHeight" | "lightModel">;
type Selection = { key: string; date: string; progress: number; north: number | null };
const formatTime = (minutes: number) => {
  const value = Math.min(1439, Math.max(0, Math.round(minutes)));
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
};

export function ApartmentLight({ property }: { property: SelectedPlan }) {
  const id = useId();
  const model = matchingLightModel(property);
  const [expanded, setExpanded] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [today, setToday] = useState("");
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const layers = useRef<HTMLSpanElement>(null);
  const firstCanvas = useRef<HTMLCanvasElement>(null);
  const displayedPixels = useRef<Float32Array | null>(null);
  const painted = useRef(false);
  const storageKey = `sunlight:v2:${property.slug}:${property.planHash}:${model?.revision ?? "none"}`;
  const ready = selection?.key === storageKey;
  const date = ready ? selection.date : "";
  const progress = ready ? selection.progress : .5;
  const north = ready && selection.north !== null ? selection.north : model?.north ?? 0;
  const day = useMemo(() => model && validSolarDate(date) ? solarDay(date, model.location) : null, [model, date]);
  const minutes = day ? day.start + progress * (day.end - day.start) : 720;
  const sun = useMemo(() => model && day ? solarDirection(date, minutes, north, model.location) : null, [model, day, date, minutes, north]);
  const floor = useMemo(() => expanded && model ? prepareFloor(model, 400) : null, [expanded, model]);
  const time = formatTime(minutes);
  const canPlay = Boolean(ready && day && day.kind !== "night" && sun && !reduced);

  useEffect(() => {
    const reveal = () => { if (window.location.hash === "#light") setExpanded(true); };
    reveal();
    window.addEventListener("hashchange", reveal);
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReduced(preference.matches); if (preference.matches) setPlaying(false); };
    update(); preference.addEventListener("change", update);
    return () => { window.removeEventListener("hashchange", reveal); preference.removeEventListener("change", update); };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    // Opening replaces the ordinary plan above this block, so restore the anchor after layout.
    const frame = requestAnimationFrame(() => disclosure.current?.scrollIntoView({ block: "start", behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [expanded]);

  useEffect(() => {
    if (!model) return;
    const current = todayAtLocation(model.location);
    let restoredDate = current, restoredProgress = .5, restoredNorth: number | null = null;
    try {
      const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
      if (stored && validSolarDate(stored.date)) restoredDate = stored.date;
      if (stored && Number.isFinite(stored.progress) && stored.progress >= 0 && stored.progress <= 1) restoredProgress = stored.progress;
      if (stored && [0, 90, 180, 270].includes(stored.north)) restoredNorth = stored.north;
    } catch { /* The preview also works without storage. */ }
    painted.current = false;
    setToday(current);
    setSelection({ key: storageKey, date: restoredDate, progress: restoredProgress, north: restoredNorth });
    setPlaying(false); setPaused(false);
  }, [storageKey, model]);

  useEffect(() => {
    if (!ready || playing || !validSolarDate(date)) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify({ date, progress, north: selection.north })); } catch { /* Storage is optional. */ }
  }, [ready, playing, storageKey, date, progress, selection]);

  useEffect(() => {
    if (!playing || !canPlay || !expanded) return;
    let previous = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const delta = Math.min(now - previous, 300) / 45000;
      previous = now;
      setSelection(current => current?.key === storageKey ? { ...current, progress: Math.min(1, current.progress + delta) } : current);
    }, 180);
    const stop = () => { if (document.hidden) { setPlaying(false); setPaused(true); } };
    document.addEventListener("visibilitychange", stop);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", stop); };
  }, [playing, canPlay, expanded, storageKey]);

  useEffect(() => {
    if (playing && progress >= 1) { setPlaying(false); setPaused(false); }
  }, [playing, progress]);

  useEffect(() => {
    if (!expanded || !model || !floor || !ready) return;
    let frame = requestAnimationFrame(() => {
      const canvas = firstCanvas.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context) return;
      if (!sun) {
        context.clearRect(0, 0, floor.width, floor.height);
        if (layers.current) { layers.current.dataset.ready = "false"; layers.current.dataset.litPixels = "0"; }
        painted.current = false;
        displayedPixels.current = null;
        return;
      }
      const start = performance.now();
      const field = renderLightField(model, floor, sun);
      const image = context.createImageData(field.width, field.height);
      const previous = painted.current && displayedPixels.current?.length === field.pixels.length ? displayedPixels.current.slice() : null;
      const current = displayedPixels.current = new Float32Array(previous ?? field.pixels);
      const duration = previous && !reduced ? 240 : 0;
      const started = performance.now();
      // Interpolate the pixels on one persistent layer, keeping opacity constant throughout.
      const draw = (now: number) => {
        const progress = duration ? Math.min(1, (now - started) / duration) : 1;
        const blend = progress * progress * (3 - 2 * progress);
        for (let i = 0; i < current.length; i++) {
          current[i] = previous ? previous[i] + (field.pixels[i] - previous[i]) * blend : field.pixels[i];
          image.data[i] = current[i];
        }
        context.putImageData(image, 0, 0);
        if (progress < 1) frame = requestAnimationFrame(draw);
      };
      draw(started);
      painted.current = true;
      if (layers.current) {
        Object.assign(layers.current.dataset, {
          ready: "true", date, time: String(minutes), north: String(north), litPixels: String(field.lit.reduce((a, b) => a + b, 0)),
          exposure: String(field.exposure.reduce((a, b) => a + b, 0)), renderMs: String(Math.round(performance.now() - start)),
        });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [expanded, model, floor, ready, sun, date, minutes, north, reduced]);

  function changeDate(value: string) {
    setPlaying(false); setPaused(false);
    setSelection(current => current ? { ...current, date: value } : current);
  }
  function changeNorth(value: string) {
    const angle = Number(value);
    const next = value !== "model" && [0, 90, 180, 270].includes(angle) ? angle : null;
    setPlaying(false); setPaused(false);
    setSelection(current => current ? { ...current, north: next } : current);
  }
  function togglePlayback() {
    if (playing) { setPlaying(false); setPaused(true); return; }
    if (progress >= 1) setSelection(current => current ? { ...current, progress: 0 } : current);
    setPaused(false); setPlaying(true);
  }
  function snapshot() {
    setPlaying(false); setPaused(true);
    if (!floor || !painted.current) return null;
    const image = document.createElement("canvas");
    image.width = floor.width; image.height = floor.height;
    const context = image.getContext("2d");
    if (!context) return null;
    if (firstCanvas.current) context.drawImage(firstCanvas.current, 0, 0);
    return image.toDataURL();
  }
  const status = !model ? "Для этой планировки показ света ещё не подготовлен. Сам план можно рассмотреть и увеличить."
    : !ready ? "Готовим планировку…"
    : !day || !sun ? "Выберите дату, чтобы посмотреть свет."
    : day.kind === "night" ? "В эту дату солнце не поднимается над горизонтом."
    : "Меняйте время — свет на плане будет плавно меняться.";

  return (
    <details ref={disclosure} className="light-disclosure" id="light" open={expanded} onToggle={event => { const open = event.currentTarget.open; setExpanded(open); if (!open) { setPlaying(false); setPaused(true); painted.current = false; } }}>
      <summary><span><Sun aria-hidden="true" /><span>Свет в квартире<small>От утра до вечера — на вашей планировке</small></span></span><ChevronDown aria-hidden="true" /></summary>
      <section className="apartment-light" aria-label="Свет в квартире" data-property-slug={property.slug} data-plan-src={property.plan} data-model-hash={model?.assetHash}>
        <noscript><p className="light-caption">Для просмотра света включите JavaScript.</p></noscript>
        {expanded && <>
          <header className="light-heading"><h3>Свет в течение дня</h3><span className="demo-tag">{model?.demonstration ? "Демо" : "Схема"}</span></header>
          {model && <div className="light-date-row">
            <label className="light-date" htmlFor={`${id}-date`}>Дата<input id={`${id}-date`} type="date" aria-label="Дата света" value={date} min="2000-01-01" max="2100-12-31" onChange={event => changeDate(event.target.value)} disabled={!ready} /></label>
            <button className="light-today" type="button" aria-pressed={date === today} disabled={!ready} onClick={() => { const value = todayAtLocation(model.location); setToday(value); changeDate(value); }}>Сегодня</button>
          </div>}
          {model && <label className="light-orientation" htmlFor={`${id}-north`}>Север на плане<select id={`${id}-north`} aria-label="Север на плане" value={ready && selection.north !== null ? String(selection.north) : "model"} disabled={!ready} onChange={event => changeNorth(event.target.value)}><option value="model">По умолчанию</option><option value="0">Сверху</option><option value="180">Снизу</option><option value="90">Справа</option><option value="270">Слева</option></select></label>}
          <div className="light-map">
            <PlanViewer image={property.plan} title={property.title} width={property.planWidth} height={property.planHeight} large lighting={model && floor ? {
              layer: <span ref={layers} className="light-layers" aria-hidden="true"><canvas ref={firstCanvas} width={floor.width} height={floor.height} /></span>,
              timeLabel: `${date} · ${time}`, snapshot,
            } : undefined} />
          </div>
          {model && <div className="light-controls">
            <div className="light-time-heading"><label htmlFor={`${id}-time`}>Время дня <span>· местное</span></label><output htmlFor={`${id}-time`} aria-live="off">{day ? time : "—"}</output></div>
            <div className="light-timeline"><button className="light-play icon-button" type="button" disabled={!canPlay} aria-label={playing ? "Остановить движение солнца" : paused ? "Продолжить движение солнца" : "Показать день"} title={playing ? "Пауза" : paused ? "Продолжить" : "Показать день"} aria-pressed={playing} onClick={togglePlayback}>{playing ? <Pause /> : <Play />}</button><div className="light-slider-group"><input className="light-time-slider" id={`${id}-time`} type="range" min="0" max="1000" step="1" value={Math.round(progress * 1000)} disabled={!ready || !day || day.kind === "night"} aria-label="Время дня" aria-valuetext={`${time}, местное время`} onChange={event => { setPlaying(false); setPaused(false); setSelection(current => current ? { ...current, progress: Number(event.target.value) / 1000 } : current); }} /><div className="light-periods" aria-hidden="true"><span>Утро</span><span>День</span><span>Вечер</span></div></div></div>
            {day && <div className="light-day-bounds"><span><Sunrise aria-hidden="true" />Восход <strong>{day.sunrise === null ? "—" : formatTime(day.sunrise)}</strong></span><span><Sunset aria-hidden="true" />Закат <strong>{day.sunset === null ? "—" : formatTime(day.sunset)}</strong></span></div>}
            {reduced && <p className="light-caption">Время можно менять ползунком. Автодвижение отключено в настройках устройства.</p>}
          </div>}
          <p className="light-status" role="status" aria-live="polite">{status}</p>
          <p className="light-caption">{model?.demonstration ? "Примерная ориентация и размеры окон. " : ""}Схема освещения, не расчёт инсоляции. Без учёта облаков и соседних зданий.</p>
        </>}
      </section>
    </details>
  );
}
