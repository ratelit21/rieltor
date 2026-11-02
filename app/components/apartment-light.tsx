"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Pause, Play, Sun } from "lucide-react";
import { prepareFloor, renderLightField, solarDirection } from "../lib/plan-light";
import type { Property } from "../lib/property-types";
import { PlanViewer } from "./plan-viewer";

type SelectedPlan = Pick<Property, "slug" | "title" | "plan" | "planHash" | "planWidth" | "planHeight" | "lightModel">;
const defaultDate = "2027-06-21";
const validDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

export function ApartmentLight({ property }: { property: SelectedPlan }) {
  const id = useId();
  const model = property.lightModel?.assetHash === property.planHash && property.lightModel.width === property.planWidth && property.lightModel.height === property.planHeight ? property.lightModel : undefined;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [expanded, setExpanded] = useState(false);
  const floor = useMemo(() => expanded && model ? prepareFloor(model) : null, [expanded, model]);
  const [minutes, setMinutes] = useState(780);
  const [north, setNorth] = useState<number | null>(model?.north ?? null);
  const [date, setDate] = useState(defaultDate);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false);
  const [results, setResults] = useState<number[] | null>(null);
  const storageKey = `sunlight:v1:${property.slug}:${property.planHash}:${model?.revision ?? "none"}`;
  const sun = useMemo(() => model && north !== null ? solarDirection(date, minutes, north, model.location) : null, [model, date, minutes, north]);
  const time = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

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
    setMinutes(780); setNorth(model?.north ?? null); setDate(defaultDate); setResults(null); setPlaying(false);
    try {
      const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
      if (stored && Number.isInteger(stored.minutes) && stored.minutes >= 0 && stored.minutes <= 1435) setMinutes(stored.minutes);
      if (stored && (stored.north === null || Number.isFinite(stored.north) && stored.north >= 0 && stored.north < 360)) setNorth(stored.north);
      if (stored && validDate(stored.date) && stored.date >= "2025-01-01" && stored.date <= "2035-12-31") setDate(stored.date);
    } catch { /* Storage is optional. */ }
    setReady(true);
  }, [storageKey, model]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      try { sessionStorage.setItem(storageKey, JSON.stringify({ minutes, north, date })); } catch { /* The controls still work without storage. */ }
    }, 400);
    return () => clearTimeout(timer);
  }, [storageKey, minutes, north, date, ready]);

  useEffect(() => {
    if (!playing || reduced || !expanded) return;
    const timer = setInterval(() => setMinutes(current => current >= 1430 ? 0 : current + 10), 180);
    const stop = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", stop);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", stop); };
  }, [playing, reduced, expanded]);

  useEffect(() => {
    if (!expanded || !model || !floor) return;
    const frame = requestAnimationFrame(() => {
      const target = canvas.current;
      const context = target?.getContext("2d");
      if (!target || !context) return;
      if (!sun) { context.clearRect(0, 0, floor.width, floor.height); target.dataset.litPixels = "0"; setResults(null); return; }
      const start = performance.now();
      const field = renderLightField(model, floor, sun);
      const image = context.createImageData(field.width, field.height);
      image.data.set(field.pixels);
      context.putImageData(image, 0, 0);
      target.dataset.litPixels = String(field.lit.reduce((sum, value) => sum + value, 0));
      target.dataset.renderMs = String(Math.round(performance.now() - start));
      target.dataset.time = String(minutes);
      setResults(field.lit);
    });
    return () => cancelAnimationFrame(frame);
  }, [expanded, model, floor, sun, minutes]);

  const count = results?.filter(value => value > 8).length ?? 0;
  const status = !model ? "Для этого плана ещё не подготовлена геометрия света." : north === null ? "Укажите ориентацию плана в настройках." : !sun ? "Выберите корректную дату." : !sun.aboveHorizon ? "Солнце за горизонтом. Прямого солнечного света нет." : count ? "Прямой свет попадает на часть пола." : "В выбранное время прямой свет через окна не попадает.";

  return (
    <details className="light-disclosure" id="light" open={expanded} onToggle={event => { const open = event.currentTarget.open; setExpanded(open); if (!open) setPlaying(false); }}>
      <summary><span><Sun aria-hidden="true" /><span>Свет в квартире<small>Посмотреть солнце и тень в течение дня</small></span></span><ChevronDown aria-hidden="true" /></summary>
      <section className="apartment-light" aria-label="Свет в квартире" data-property-slug={property.slug} data-plan-src={property.plan} data-model-hash={model?.assetHash}>
        <noscript><p className="light-caption">Интерактивный свет требует JavaScript. Исходный план доступен выше.</p></noscript>
        {expanded && <>
          <p className="light-example-note">Демонстрационная модель. Окна, стены и высоты заданы для примера, это не реальная квартира.</p>
          {model && floor && <>
            <header className="light-heading"><h3>Свет и тень</h3><output htmlFor={`${id}-time`}>{time}</output></header>
            <div className="light-map" style={{ maxWidth: `${model.width / model.height * 500}px` }}>
              <PlanViewer image={property.plan} title={property.title} width={property.planWidth} height={property.planHeight} large lighting={{ layer: <canvas ref={canvas} className="light-overlay" width={floor.width} height={floor.height} aria-hidden="true" />, timeLabel: `${date} · ${time}`, snapshot: () => { setPlaying(false); return canvas.current?.toDataURL() ?? null; } }} />
            </div>
            <div className="light-toolbar"><button className="light-play" type="button" disabled={reduced || north === null || !sun} aria-label={playing ? "Остановить движение солнца" : "Показать движение солнца"} aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}{playing ? "Пауза" : "Показать день"}</button><div className="light-legend"><span><i className="light-swatch light-swatch-sun" />Солнце</span><span><i className="light-swatch light-swatch-shade" />Тень</span></div></div>
            <label className="light-control-label" htmlFor={`${id}-time`}>Время суток · Уфа</label>
            <input className="light-time-slider" id={`${id}-time`} type="range" min="0" max="1435" step="5" value={minutes} aria-label="Время суток" aria-valuetext={`${time}, местное время`} onChange={event => { setPlaying(false); setMinutes(Number(event.target.value)); }} />
            <div className="light-time-ticks" aria-hidden="true"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:55</span></div>
            <label className="light-date">Дата<input type="date" aria-label="Дата света" value={date} min="2025-01-01" max="2035-12-31" onChange={event => { setPlaying(false); setDate(event.target.value); }} /></label>
            {reduced && <p className="light-caption">Движение отключено по настройкам устройства. Время можно менять вручную.</p>}
          </>}
          <p className="light-status" role="status" aria-live={playing ? "off" : "polite"}>{status}</p>
          {model && <details className="light-adjustments"><summary>Ориентация и условия примера <ChevronDown /></summary><div className="light-adjustment-fields">
            <label className="north-picker">Север на плане<select aria-label="Север на плане" value={north === null ? "" : [0, 90, 180, 270].includes(north) ? String(north) : "custom"} onChange={event => { setPlaying(false); if (event.target.value !== "custom") setNorth(event.target.value === "" ? null : Number(event.target.value)); }}><option value="">Неизвестно</option><option value="0">Сверху</option><option value="90">Справа</option><option value="180">Снизу</option><option value="270">Слева</option>{north !== null && ![0, 90, 180, 270].includes(north) && <option value="custom">{north}° · модель</option>}</select></label>
            <label htmlFor={`${id}-north`}>Угол севера <output>{north === null ? "Не указан" : `${north}°`}</output></label><input id={`${id}-north`} type="range" aria-label="Угол севера" min="0" max="359" step="1" value={north ?? 0} onChange={event => { setPlaying(false); setNorth(Number(event.target.value)); }} />
            <button className="back-link" type="button" onClick={() => setNorth(model.north)}>Восстановить ориентацию модели</button>
            <ul className="light-room-results">{model.regions.map((region, index) => <li key={region.id} data-room={region.id} data-lit={Boolean(sun && results && results[index] > 8)}><span>{region.label}</span><span>{!sun ? "Ориентация не задана" : results && results[index] > 8 ? "Свет на части пола" : "Без прямого света"}</span></li>)}</ul>
          </div></details>}
          <p className="light-caption">Приближённая схема, не расчёт инсоляции. Без облаков, соседних домов и балконных преград; внутренние двери в модели открыты.</p>
        </>}
      </section>
    </details>
  );
}
