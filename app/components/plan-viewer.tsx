"use client";

import { useRef, useState, type ReactNode } from "react";
import { Expand, Minus, Plus, X } from "lucide-react";
import Image from "next/image";
import { withBasePath } from "../lib/paths";

type Lighting = { layer: ReactNode; snapshot: () => string | null; timeLabel: string };
export function PlanViewer({ image, title = "Демонстрационная планировка", large = false, eager = false, width = 481, height = 260, lighting }: { image: string; title?: string; large?: boolean; eager?: boolean; width?: number; height?: number; lighting?: Lighting }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(1);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  return <div className={`plan-viewer ${large ? "plan-viewer-large" : ""}`}>
    <button ref={trigger} className="plan-preview" aria-label="Увеличить план" onClick={() => { setZoom(1); setSnapshot(lighting?.snapshot() ?? null); dialog.current?.showModal(); }}><span className="plan-image-frame" style={{ width: Math.min(width, width / height * (large ? 480 : 400)) }}><Image src={withBasePath(image)} alt={title} width={width} height={height} loading={large || eager ? "eager" : "lazy"} unoptimized />{lighting?.layer}</span><span className="plan-expand"><Expand />Увеличить план</span></button>
    <dialog ref={dialog} className="plan-dialog" aria-label={lighting ? "Свет и тень: планировка" : "Просмотр планировки"} onClose={() => trigger.current?.focus({ preventScroll: true })} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}><div className="plan-dialog-inner"><div className="plan-toolbar"><span>{title}{lighting ? ` · ${lighting.timeLabel}` : ""}</span><div><button className="icon-button" aria-label="Уменьшить" disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom - .5))}><Minus /></button><span aria-live="polite">{Math.round(zoom * 100)}%</span><button className="icon-button" aria-label="Увеличить" disabled={zoom >= 3} onClick={() => setZoom(Math.min(3, zoom + .5))}><Plus /></button><button className="icon-button" aria-label="Закрыть план" onClick={() => dialog.current?.close()}><X /></button></div></div><div className="plan-scroll"><div style={{ width: `${zoom * 100}%`, minHeight: "100%" }}><div className="zoomed-plan-frame"><Image src={withBasePath(image)} alt={title} width={width} height={height} unoptimized loading="eager" className="zoomed-plan" />{snapshot && <img src={snapshot} width={width} height={height} alt="" className="light-overlay" />}</div></div></div><p className="plan-disclaimer">Демонстрационная планировка. Для реальной квартиры нужны исходные документы. Увеличение не добавляет детализации исходнику.</p></div></dialog>
  </div>;
}
