"use client";

import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Image from "next/image";
import Link from "next/link";
import { discussionPath, propertyPath, formatPrice } from "./lib/property-links";
import { withBasePath } from "./lib/paths";
import type { Property } from "./lib/property-types";
import { ArrowRight } from "lucide-react";
import { useJourney } from "./home-experience";

gsap.registerPlugin(useGSAP);
const steps = [
  { title: "Знакомство", heading: "Сначала — вы и ваша задача.", text: "Район, бюджет, привычки и планы. Начинаем с разговора, чтобы искать подходящую вам квартиру." },
  { title: "Пространство", heading: "Представим обычный день дома.", text: "Где собираться вместе, хранить вещи, работать и отдыхать. За красивой картинкой ищем удобство для вашей жизни." },
  { title: "Ваша квартира", heading: "Переведём пожелания в конкретный выбор.", text: "Сравним комнаты и проходные зоны, условия покупки и вопросы к застройщику. Каждый вариант обсудим предметно." },
];

const frames = [
  { left: "59%", top: "13%", width: "29%", height: "72%" },
  { left: "8%", top: "10%", width: "84%", height: "80%" },
  { left: "6%", top: "7%", width: "88%", height: "65%" },
];

type JourneyProperty = Pick<Property, "slug" | "title" | "rooms" | "complex" | "price" | "plan" | "planWidth" | "planHeight">;
export function Journey({ options }: { options: JourneyProperty[] }) {
  const root = useRef<HTMLElement>(null);
  const previous = useRef(0);
  const { step, setStep } = useJourney();
  const [selectedSlug, setSelectedSlug] = useState(options[0].slug);
  const property = options.find(item => item.slug === selectedSlug) ?? options[0];
  const propertyHref = propertyPath(property);
  const discussionHref = discussionPath(property);
  useGSAP(() => {
    const from = previous.current;
    previous.current = step;
    const media = gsap.matchMedia();
    let firstRun = true;
    media.add({ reduced: "(prefers-reduced-motion: reduce)", regular: "(prefers-reduced-motion: no-preference)" }, context => {
      const animate = firstRun && from !== step && !context.conditions?.reduced;
      firstRun = false;
      const layers = root.current!.querySelectorAll<HTMLElement>(".story-layer");
      gsap.set(layers, { autoAlpha: 0, zIndex: 0, clipPath: "inset(0% 0% 0% 0%)" });
      gsap.set(layers[step], { autoAlpha: 1, zIndex: 2 });
      if (!animate) return;
      const frame = frames[from];
      const right = 100 - parseFloat(frame.left) - parseFloat(frame.width);
      const bottom = 100 - parseFloat(frame.top) - parseFloat(frame.height);
      gsap.set(layers[from], { autoAlpha: 1, zIndex: 1 });
      gsap.timeline({ defaults: { duration: 1.05, ease: "power3.inOut" } })
        .fromTo(layers[step], { clipPath: `inset(${frame.top} ${right}% ${bottom}% ${frame.left})` }, { clipPath: "inset(0% 0% 0% 0%)" });
    });
    return () => media.revert();
  }, { scope: root, dependencies: [step], revertOnUpdate: true });
  return <section ref={root} id="journey" className="journey" aria-labelledby="journey-title">
    <div className="section-heading"><h2 id="journey-title" tabIndex={-1}>От знакомства — к вашей квартире</h2></div>
    <div className="journey-layout">
      <div className="story-stage" data-step={step} role="img" aria-label={`${steps[step].title}. ${step === 0 ? "Иллюстративный портрет риелтора" : step === 1 ? "Пример жилого пространства, не объект продажи" : `Демонстрационная планировка: ${property.title}, условная цена ${formatPrice(property.price)}`}`}>
        <div className={`story-layer story-person ${step === 0 ? "is-current" : ""}`} aria-hidden="true"><Image src={withBasePath("/images/hero-portrait.webp")} width={475} height={385} alt="" loading="eager" sizes="(max-width: 700px) 85vw, 480px" /><span className="story-caption">Портрет — иллюстрация</span></div>
        <div className={`story-layer story-space ${step === 1 ? "is-current" : ""}`} aria-hidden="true"><Image src={withBasePath("/images/living-space.webp")} fill alt="" sizes="(max-width: 900px) 90vw, 60vw" /><span className="story-caption">Пример пространства, не объект продажи</span></div>
        <div className={`story-layer story-apartment ${step === 2 ? "is-current" : ""}`} aria-hidden="true" data-property-slug={property.slug}><div className="story-plan"><Image src={withBasePath(property.plan)} width={property.planWidth} height={property.planHeight} alt="" loading="eager" unoptimized /></div><div className="story-property"><span><strong>{property.title}</strong><span>ЖК «{property.complex}» · пример</span></span><span>{formatPrice(property.price)}</span></div></div>
        <span className="scene-number" aria-hidden="true">0{step + 1}</span>
      </div>
      <div className="journey-copy"><div className="step-controls" role="group" aria-label="Этапы выбора квартиры">{steps.map((item, index) => <button key={item.title} className="step-button" aria-pressed={step === index} onClick={() => setStep(index)}><span>0{index + 1}</span>{item.title}</button>)}</div><div className="step-description" aria-live="polite" aria-atomic="true"><h3>{steps[step].heading}</h3><p>{steps[step].text}</p></div><div className="scene-choice">{step === 2 && <label>Выберите пример квартиры<select aria-label="Квартира в сцене" value={property.slug} onChange={event => setSelectedSlug(event.target.value)}>{options.map(item => <option key={item.slug} value={item.slug}>{item.rooms === 0 ? "Студия" : `${item.rooms} комн.`} · {formatPrice(item.price)}</option>)}</select></label>}</div><div className="scene-actions">{step < 2 ? <button className="button button-light" onClick={() => setStep(step + 1)}>{step === 0 ? "Представить пространство" : "Перейти к планировке"}<ArrowRight /></button> : <><Link href={discussionHref} className="button button-light">Обсудить квартиру <ArrowRight /></Link><Link href={propertyHref} className="underlined-link">Подробнее об объекте</Link></>}</div></div>
    </div>
  </section>;
}
