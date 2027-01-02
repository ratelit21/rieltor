"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Expand, Minus, Plus, X } from "lucide-react";
import { PlanArtwork } from "./plan-artwork";
import { useDialogScrollLock } from "./use-dialog-scroll-lock";

type Lighting = { layer: ReactNode; snapshot: () => string | null; timeLabel: string };
export function PlanViewer({ image, title = "Демонстрационная планировка", large = false, eager = false, width = 481, height = 260, lighting }: { image: string; title?: string; large?: boolean; eager?: boolean; width?: number; height?: number; lighting?: Lighting }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const keyboardReturn = useRef(false);
  const [zoom, setZoom] = useState(1);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  useDialogScrollLock(open);
  return <div className={`plan-viewer ${large ? "plan-viewer-large" : ""}`}>
    <button ref={trigger} type="button" className="plan-preview" aria-haspopup="dialog" aria-label={`Увеличить план: ${title}`} onClick={event => { keyboardReturn.current = event.detail === 0; setZoom(1); setSnapshot(lighting?.snapshot() ?? null); dialog.current?.showModal(); dialog.current?.focus({ preventScroll: true }); setOpen(true); }}><span className="plan-image-frame" style={{ width: Math.min(width, width / height * (large ? 480 : 400)) }}><PlanArtwork image={image} title={title} width={width} height={height} loading={large || eager ? "eager" : "lazy"} />{lighting?.layer}</span><span className="plan-expand"><Expand aria-hidden="true" /><span>Увеличить план</span></span></button>
    <dialog ref={dialog} className="plan-dialog" tabIndex={-1} aria-label={lighting ? "Свет и тень: планировка" : "Просмотр планировки"} onKeyDown={event => { if (event.key === "Tab" || event.key === "Escape") keyboardReturn.current = true; }} onClose={() => { setOpen(false); if (keyboardReturn.current) trigger.current?.focus({ preventScroll: true }); else if (document.activeElement === trigger.current) trigger.current?.blur(); }} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}><div className="plan-dialog-inner"><div className="plan-toolbar"><span>{title}{lighting ? ` · ${lighting.timeLabel}` : ""}</span><div><button className="icon-button" aria-label="Уменьшить" disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom - .5))}><Minus /></button><span aria-live="polite">{Math.round(zoom * 100)}%</span><button className="icon-button" aria-label="Увеличить" disabled={zoom >= 3} onClick={() => setZoom(Math.min(3, zoom + .5))}><Plus /></button><button className="icon-button" aria-label="Закрыть план" onClick={() => dialog.current?.close()}><X /></button></div></div><div className="plan-scroll"><div style={{ "--plan-width": `${width}px`, "--plan-ratio": width / height, "--plan-zoom": zoom } as CSSProperties}><div className="zoomed-plan-frame"><PlanArtwork image={image} title={title} width={width} height={height} loading="eager" className="zoomed-plan" />{snapshot && <img src={snapshot} width={width} height={height} alt="" className="light-overlay" />}</div></div></div><p className="plan-disclaimer">Демонстрационная планировка. Для реальной квартиры нужны исходные документы. Увеличение не добавляет детализации исходнику.</p></div></dialog>
  </div>;
}
