"use client";

import { useEffect } from "react";

export function useDialogScrollLock(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const body = document.body;
    const root = document.documentElement;
    const scroll = window.scrollY;
    const previous = { position: body.style.position, top: body.style.top, width: body.style.width, overflow: root.style.overflow };
    body.style.position = "fixed";
    body.style.top = `${-scroll}px`;
    body.style.width = "100%";
    root.style.overflow = "hidden";
    return () => {
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.width = previous.width;
      root.style.overflow = previous.overflow;
      window.scrollTo({ top: scroll, behavior: "instant" });
    };
  }, [open]);
}
