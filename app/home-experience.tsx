"use client";

import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

const JourneyContext = createContext<{
  step: number;
  setStep: Dispatch<SetStateAction<number>>;
  returnToIntroduction: () => void;
} | null>(null);

export function HomeExperience({ children }: { children: ReactNode }) {
  const [step, setStep] = useState(0);

  function returnToIntroduction() {
    setStep(0);
    requestAnimationFrame(() => {
      const section = document.getElementById("journey");
      document.getElementById("journey-title")?.focus({ preventScroll: true });
      section?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
      });
    });
  }

  return <JourneyContext.Provider value={{ step, setStep, returnToIntroduction }}>{children}</JourneyContext.Provider>;
}

export function useJourney() {
  const context = useContext(JourneyContext);
  if (!context) throw new Error("Journey controls require HomeExperience");
  return context;
}

export function IntroductionLink() {
  const { returnToIntroduction } = useJourney();
  return <a className="skip-link" href="#journey" onClick={event => { event.preventDefault(); returnToIntroduction(); }}>Перейти к знакомству</a>;
}
